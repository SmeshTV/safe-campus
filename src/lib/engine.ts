import {
  ADVANCE_PAY,
  BRAND_TOKENS,
  CREDENTIALS,
  DROPPER,
  KZ_PHRASES,
  LEGENDS,
  LURE,
  REMOTE,
  RISKY_TLDS,
  SECRECY,
  SHORTENERS,
  TRUSTED_NUMBERS,
  URGENCY,
  WHITELIST,
} from '../data/signals';

export type Severity = 'high' | 'medium' | 'low';

export type Finding = {
  id: string;
  title: string;
  detail: string;
  severity: Severity;
  points: number;
};

export type Verdict = {
  score: number;
  level: Severity;
  headline: string;
  findings: Finding[];
  actions: string[];
  links: CheckedLink[];
};

export type CheckedLink = {
  raw: string;
  domain: string;
  suspicious: boolean;
  reason: string;
};

const LEVEL_TEXT: Record<Severity, string> = {
  high: 'Высокий риск: почти наверняка развод',
  medium: 'Средний риск: не отвечайте, проверьте независимым каналом',
  low: 'Низкий риск: явных признаков мошенничества не нашли',
};

/* ---------------- helpers ---------------- */

function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/\s+/g, ' ')
    .trim();
}

function hitsIn(text: string, lexicon: string[]): string[] {
  const hits: string[] = [];
  for (const phrase of lexicon) {
    if (text.includes(phrase)) hits.push(phrase);
  }
  return [...new Set(hits)];
}

/** Расстояние Левенштейна: нужно, чтобы найти подменённую букву в домене. */
export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  const cur = new Array<number>(b.length + 1);
  for (let i = 1; i <= a.length; i++) {
    cur[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min(cur[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j++) prev[j] = cur[j];
  }
  return prev[b.length];
}

export function extractLinks(text: string): string[] {
  const found = text.match(
    /https?:\/\/[^\s"'<>]+|www\.[^\s"'<>]+|[a-z0-9][a-z0-9-]*\.(?:kz|com|net|org|ru|gld|xyz|top|online|shop|click|icu|site|live|sbs|cyou)(?:\/[^\s"'<>]*)?/gi,
  );
  return [...new Set(found ?? [])].slice(0, 8);
}

function domainOf(raw: string): string {
  let d = raw.replace(/^https?:\/\//i, '').replace(/^www\./i, '');
  d = d.split('/')[0].split('?')[0].split(':')[0];
  return d.toLowerCase();
}

function registrable(domain: string): string {
  const parts = domain.split('.');
  if (parts.length >= 3 && parts[parts.length - 2].length <= 3 && parts[parts.length - 1].length <= 3) {
    return parts.slice(-3).join('.');
  }
  return parts.slice(-2).join('.');
}

function rootLabel(domain: string): string {
  return registrable(domain).split('.')[0];
}

export function normalizePhone(v: string): string {
  return v.replace(/[^\d+]/g, '').replace(/^\+/, '');
}

export function levelLabel(level: Severity): string {
  return LEVEL_TEXT[level];
}

/* ---------------- ссылки ---------------- */

function analyzeDomain(domain: string, out: Finding[]): CheckedLink {
  const base = registrable(domain);
  const root = rootLabel(domain);
  let suspicious = false;
  let reason = '';

  const listed = WHITELIST.find((w) => base === w || base.endsWith(`.${w}`));
  if (listed) {
    return { raw: domain, domain: base, suspicious: false, reason: `${base} совпадает с официальным доменом ${listed}` };
  }

  if (/^\d+\.\d+\.\d+\.\d+$/.test(domain)) {
    out.push({
      id: 'ip-host',
      title: 'Ссылка ведёт на голый IP-адрес',
      detail: `У страницы нет доменного имени, только набор цифр: ${domain}. Банки, госорганы и вузы так не работают, адрес собирают на скорую руку.`,
      severity: 'high',
      points: 26,
    });
    suspicious = true;
    reason = 'хост указан IP-адресом вместо домена';
  }

  const tld = base.split('.').pop() ?? '';
  if (RISKY_TLDS.includes(tld)) {
    out.push({
      id: 'tld',
      title: `Редкая зона .${tld}`,
      detail: `Зона .${tld} продаётся дёшево и без проверки владельца, под разовые фишинговые страницы её берут чаще всего. Казахстанские организации используют домен .kz.`,
      severity: 'medium',
      points: 14,
    });
    suspicious = true;
    reason = `домен в зоне .${tld}`;
  }

  const brand = BRAND_TOKENS.find((b) => root.includes(b) || domain.includes(b));
  if (brand && !listed) {
    const honest = WHITELIST.find((w) => w.includes(brand));
    out.push({
      id: 'brand-impersonation',
      title: `Бренд «${brand}» стоит в чужом домене`,
      detail: `Строка «${brand}» есть в написании адреса, но зарегистрирован он как ${base}. Так делают, чтобы адрес выглядел знакомым и не вызывал вопросов. ${
        honest ? `Настоящий адрес: ${honest}.` : 'Сверьте домен на официальном сайте организации.'
      }`,
      severity: 'high',
      points: 24,
    });
    suspicious = true;
    reason = `чужой домен использует название «${brand}»`;
  }

  if (!suspicious) {
    const near = WHITELIST.map((w) => ({ w, d: levenshtein(root, rootLabel(w)) })).sort(
      (a, b) => a.d - b.d,
    )[0];
    if (near && near.d > 0 && near.d <= 2 && root.length > 4) {
      out.push({
        id: 'typosquat',
        title: `Домен отличается от ${near.w} на ${near.d} ${near.d === 1 ? 'символ' : 'символа'}`,
        detail: `Оригинал — ${near.w}, вам прислали ${base}. Разница в одну букву, на бегу её не заметить, а платёж уйдёт тому, кто купил похожий адрес.`,
        severity: 'high',
        points: 25,
      });
      suspicious = true;
      reason = `адрес на ${near.d} символа отличается от ${near.w}`;
    }
  }

  const labels = domain.split('.');
  if (labels.length > 3) {
    out.push({
      id: 'subdomain-depth',
      title: 'Много уровней поддомена',
      detail: `Адрес «${domain}» построен так, что самое понятное слово стоит слева, а реальный владелец — справа: ${base}. Человек читает адрес слева направо и верит первому слову.`,
      severity: 'medium',
      points: 12,
    });
    suspicious = true;
    reason = `владелец адреса — ${base}, всё слева от него — поддомен`;
  }

  if (root.includes('-') && root.length > 8) {
    out.push({
      id: 'hyphen',
      title: 'Имя собрано склейкой слов через дефис',
      detail: `«${root}» читается как два слова. Официальные сервисы так не называются: у них короткое имя без переносов, а дефисы ставят, чтобы занять похожее на бренд написание.`,
      severity: 'low',
      points: 7,
    });
    suspicious = true;
    reason = 'имя собрано склейкой слов через дефис';
  }

  if (SHORTENERS.includes(base)) {
    out.push({
      id: 'shortener',
      title: 'Ссылка сокращена сервисом-прокладкой',
      detail: `${base} скрывает настоящий адрес. Пока вы его не раскрыли, вы не знаете, куда попадёте, и не увидите подмену.`,
      severity: 'medium',
      points: 13,
    });
    suspicious = true;
    reason = 'сокращённая ссылка, настоящий адрес скрыт';
  }

  if (!suspicious) reason = `подмен не нашли, но домен ${base} не входит в список официальных`;

  return { raw: domain, domain: base, suspicious, reason };
}

/* ---------------- главный проход ---------------- */

export function analyze(input: { text: string; links: string[]; phone: string }): Verdict {
  const text = normalize(input.text);
  const findings: Finding[] = [];
  const links: CheckedLink[] = [];

  const rawLinks = [...new Set([...input.links.filter(Boolean), ...extractLinks(input.text)])];
  for (const raw of rawLinks) {
    const d = domainOf(raw);
    if (!d) continue;
    links.push(analyzeDomain(d, findings));
  }

  if (rawLinks.some((r) => r.startsWith('http://'))) {
    findings.push({
      id: 'http',
      title: 'Страница открыта по http без шифрования',
      detail: 'Адрес начинается с http://, а не https://. Данные, которые вы введёте в форму на такой странице, уходят открытым текстом.',
      severity: 'medium',
      points: 10,
    });
  }

  if (/(qr[- ]?код|кьюар|отсканируй|сканируйте qr|просканируй)/.test(text)) {
    findings.push({
      id: 'qr',
      title: 'Вам предлагают отсканировать QR',
      detail:
        'QR открывает ссылку, которую вы не видите до нажатия. Антифрод-центр предупреждает: листовки с QR «оплати проезд», «получи выплату» и «проверь чек» ведут на фишинговые формы оплаты.',
      severity: 'medium',
      points: 12,
    });
  }

  const cred = hitsIn(text, CREDENTIALS);
  if (cred.length) {
    findings.push({
      id: 'credentials',
      title: 'Просят код из SMS, CVV или данные карты',
      detail: `В тексте встречается: ${cred.slice(0, 4).join(', ')}. Ни один банк, полиция или вуз не спрашивает код из сообщения и три цифры с обратной стороны карты. Правило одно: код не говорят никому.`,
      severity: 'high',
      points: 28,
    });
  }

  const legend = hitsIn(text, LEGENDS);
  if (legend.length) {
    findings.push({
      id: 'legend',
      title: 'Легенда про «безопасный счёт» или звонок из банка и полиции',
      detail: `Узнано: ${legend.slice(0, 4).join(', ')}. Понятия «безопасный счёт» в казахстанских банках не существует. Сотрудник банка не звонит первым с требованием перевести деньги, а полиция не решает вопросы через переводы.`,
      severity: 'high',
      points: 26,
    });
  }

  const remote = hitsIn(text, REMOTE);
  if (remote.length) {
    findings.push({
      id: 'remote',
      title: 'Просят установить приложение удалённого доступа',
      detail: `${remote.slice(0, 3).join(', ')}. Как только удалённое управление подключено, человек видит экран, диктует SMS-код и сам нажимает «перевести». По данным Антифрод-центра это самая прибыльная схема в Казахстане.`,
      severity: 'high',
      points: 27,
    });
  }

  const drop = hitsIn(text, DROPPER);
  if (drop.length) {
    findings.push({
      id: 'dropper',
      title: 'Предлагают сдать в аренду карту или ИИН',
      detail: `${drop.slice(0, 3).join(', ')}. Это дропперство: через ваш счёт прогоняют чужие, чаще всего украденные деньги. Отвечает владелец карты, вплоть до уголовной ответственности, даже если был уверен, что просто подрабатывает.`,
      severity: 'high',
      points: 30,
    });
  }

  const adv = hitsIn(text, ADVANCE_PAY);
  if (adv.length) {
    findings.push({
      id: 'advance',
      title: 'Требуют оплату вперёд',
      detail: `${adv.slice(0, 3).join(', ')}. Любое «заплати, чтобы получить»: налог, комиссия, бронь места, взнос за сертификат. Легальные сервисы удерживают плату из суммы, а не просят перевести её заранее незнакомому человеку.`,
      severity: 'medium',
      points: 16,
    });
  }

  const lure = hitsIn(text, LURE);
  if (lure.length) {
    findings.push({
      id: 'lure',
      title: 'Замануха на лёгкий заработок',
      detail: `${lure.slice(0, 3).join(', ')}. Студенческие чаты в Казахстане получают такие предложения каждый день. Схема почти всегда уходит в предоплату либо в обнал через карту студента.`,
      severity: 'medium',
      points: 14,
    });
  }

  const urgency = hitsIn(text, URGENCY);
  if (urgency.length) {
    findings.push({
      id: 'urgency',
      title: 'Давят временем',
      detail: `${urgency.slice(0, 3).join(', ')}. Срочность отключает проверку: человек боится потерять доступ и действует, не читая. Настоящая организация называет срок и канал, где можно уточнить.`,
      severity: 'medium',
      points: 11,
    });
  }

  const secrecy = hitsIn(text, SECRECY);
  if (secrecy.length) {
    findings.push({
      id: 'secrecy',
      title: 'Запрещают кому-либо рассказывать',
      detail: `${secrecy.slice(0, 3).join(', ')}. Просьба скрыть разговор от семьи, куратора или банка — главный маркер социальной инженерии. Настоящему сотруднику не опасно, если вы переспросите близкого человека.`,
      severity: 'high',
      points: 20,
    });
  }

  const kz = hitsIn(text, KZ_PHRASES);
  if (kz.length) {
    findings.push({
      id: 'kz',
      title: 'Давление на казахском: «шұғыл», «кодты айтыңыз»',
      detail: `${kz.slice(0, 3).join(', ')}. Часть обзвонов идёт на казахском с той же схемой: срочность, код, блокировка счёта.`,
      severity: 'medium',
      points: 12,
    });
  }

  if (/(переведите|переведи|отправьте смс|пришлите смс|оплатите сейчас)/.test(text) && !cred.length) {
    findings.push({
      id: 'push',
      title: 'Деньги нужно перевести прямо сейчас',
      detail: 'Сообщение не информирует, а требует перевода. Рассылки вуза и банка на этом не заканчиваются.',
      severity: 'low',
      points: 6,
    });
  }

  if (/(выигр|побед|акцион|розыгрыш|бесплатн|скид)/.test(text) && adv.length) {
    findings.push({
      id: 'prize',
      title: 'Розыгрыш с оплатой «для получения приза»',
      detail: 'Приз, который требует предварительной оплаты, не существует. Человек платит «комиссию» или «налог» и исчезает вместе с контактом.',
      severity: 'medium',
      points: 13,
    });
  }

  const phone = normalizePhone(input.phone);
  if (phone) {
    const trusted = TRUSTED_NUMBERS.find((t) => normalizePhone(t.value) === phone);
    if (trusted) {
      findings.push({
        id: 'trusted-phone',
        title: `Номер ${input.phone.trim()} относится к сервису «${trusted.label}»`,
        detail: 'Это короткий официальный номер государственного сервиса, частный абонент занять его не может.',
        severity: 'low',
        points: -18,
      });
    } else if (phone.length >= 10 && !phone.startsWith('77') && !phone.startsWith('87')) {
      findings.push({
        id: 'foreign-phone',
        title: 'Звонок с иностранного номера',
        detail:
          'Абонентский номер не начинается с казахстанского кода. «Служба безопасности банка» и «полиция» из-за границы не звонят: подмену номера определяют по коду страны, а не по имени в контактах.',
        severity: 'medium',
        points: 12,
      });
    }
    if (/(^|\D)(\d)\2{3}(\D|$)/.test(phone) || /1234|4321/.test(phone)) {
      findings.push({
        id: 'pattern-phone',
        title: 'Номер собран повторяющимися цифрами',
        detail: 'Такие номера выдают в массовых обзвонах через VoIP-шлюз: виртуальная сим-карта стоит копейки и её не жалко сжечь после обзвона.',
        severity: 'low',
        points: 7,
      });
    }
  }

  const official = WHITELIST.find((w) => links.some((l) => l.domain === w || l.domain.endsWith(`.${w}`)));
  if (official) {
    findings.push({
      id: 'official-domain',
      title: `Часть ссылок ведёт на официальный домен ${official}`,
      detail: 'Но сверяйте не название в тексте письма, а адрес в строке браузера: в одном поддельном письме могут быть и настоящая ссылка, и поддельная кнопка.',
      severity: 'low',
      points: -12,
    });
  }

  if (/(спасибо за обращение|номер вашей заявки|индивидуальный консультант)/.test(text) && !cred.length && !legend.length) {
    findings.push({
      id: 'service-tone',
      title: 'Тон служебного ответа, без давления',
      detail: 'В тексте нет требования срочно перевести деньги или раскрыть код. Так обычно пишет поддержка, а не мошенники.',
      severity: 'low',
      points: -8,
    });
  }

  if (!findings.length) {
    findings.push({
      id: 'nothing',
      title: 'Признаков не найдено',
      detail:
        'Движок смотрит на зоны и поддомены, просьбы о коде, давление временем, скрытность и предоплату. Отсутствие находок не равен безопасности: если в сообщении есть перевод денег, уточните по номеру, который вы нашли сами, а не в этом сообщении.',
      severity: 'low',
      points: 0,
    });
  }

  const highCount = findings.filter((f) => f.severity === 'high').length;
  const raw = findings.reduce((acc, f) => acc + f.points, 0);
  let score = Math.max(2, Math.min(97, raw));

  /*
   * Пороги. Один доказанный подменённый адрес опаснее, чем сумма мягких
   * признаков, поэтому для них задан нижний уровень явно.
   */
  const STRONG_LINK = ['typosquat', 'ip-host', 'brand-impersonation'];
  if (findings.some((f) => STRONG_LINK.includes(f.id))) score = Math.max(score, 70);
  if (highCount >= 1) score = Math.max(score, 45);
  if (highCount >= 2) score = Math.max(score, 62);
  if (highCount >= 3) score = Math.max(score, 78);

  const level: Severity = score >= 60 ? 'high' : score >= 30 ? 'medium' : 'low';

  return {
    score,
    level,
    headline: LEVEL_TEXT[level],
    findings: findings.sort((a, b) => b.points - a.points),
    actions: buildActions(level, findings),
    links,
  };
}

function buildActions(level: Severity, findings: Finding[]): string[] {
  const ids = new Set(findings.map((f) => f.id));
  const list: string[] = [];

  if (level === 'high') {
    list.push('Не открывайте ссылку и не отвечайте. Если уже открыли — закройте вкладку и ничего не вводите.');
    list.push('Если звонили «из банка»: положите трубку и перезвоните по номеру на обороте карты. Номер, с которого звонили вам, для проверки не подходит.');
    list.push('Если деньги уже ушли: звоните 116, это горячая линия Антифрод-центра, и параллельно 102. Решают минуты, перевод можно остановить, пока средства не сняли с карты получателя.');
  } else if (level === 'medium') {
    list.push('Не торопитесь. Проверьте информацию в официальном приложении или на сайте, который вы открыли сами, а не по ссылке из сообщения.');
    list.push('Спросите куратора, деканат или банк по номеру 116, прежде чем что-то оплачивать.');
  } else {
    list.push('Прямой угрозы не видно, но правило остаётся: код из SMS и данные карты не сообщают никому.');
  }

  if (ids.has('credentials') || ids.has('remote')) {
    list.push('Если успели что-то ввести: смените пароль банковского приложения и проверьте список подключённых устройств.');
  }
  if (ids.has('dropper')) {
    list.push('Не отдавайте свою карту и ИИН в аренду. Операции идут по вашему счёту, и объясняться с банком и полицией будете вы, а не тот, кто предложил подработку.');
  }
  if (ids.has('qr')) list.push('QR не сканируйте: адрес, который вы не видите до нажатия, может вести на форму оплаты.');
  if (ids.has('advance')) list.push('Любую «оплату за получение» остановите. Настоящая выплата не требует предварительного перевода.');

  list.push('Сохраните скриншот, добавьте номер или ссылку в раздел «Жалобы» этой платформы и передайте данные на 116.');
  return list;
}
