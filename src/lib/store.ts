/**
 * Хранилище демо-режима.
 *
 * Всё живёт в localStorage: инциденты, контакты доверия, журнал тревог,
 * история проверок и жалобы на номера/сайты. Так прототип работает без
 * сервера и его можно показать на ноутбуке даже без интернета.
 * Под Supabase заводится заменой двух функций: readState() и writeState().
 */

export type CategoryId =
  | 'scam'
  | 'unsafe_place'
  | 'conflict'
  | 'theft'
  | 'follow'
  | 'data_leak';

export type ZoneId =
  | 'main'
  | 'lab'
  | 'dorm'
  | 'canteen'
  | 'sport'
  | 'parking'
  | 'gate'
  | 'park';

export type IncidentStatus = 'new' | 'in_progress' | 'resolved';

export type Incident = {
  id: string;
  title: string;
  category: CategoryId;
  zone: ZoneId;
  detail: string;
  anonymous: boolean;
  author: string;
  createdAt: string;
  updatedAt: string;
  status: IncidentStatus;
  note: string;
};

export type TrustContact = {
  id: string;
  name: string;
  phone: string;
  relation: string;
};

export type AlertLog = {
  id: string;
  at: string;
  silent: boolean;
  coords: { lat: number; lng: number } | null;
  message: string;
  contacts: string[];
};

export type FraudReport = {
  id: string;
  at: string;
  kind: 'phone' | 'link' | 'text';
  value: string;
  score: number;
  comment: string;
};

export type StoredCheck = {
  id: string;
  at: string;
  score: number;
  level: 'low' | 'medium' | 'high';
  summary: string;
};

export type State = {
  incidents: Incident[];
  contacts: TrustContact[];
  alerts: AlertLog[];
  reports: FraudReport[];
  checks: StoredCheck[];
};

const KEY = 'safe-campus-ortaq-v1';

export const CATEGORY_LABEL: Record<CategoryId, string> = {
  scam: 'Мошенничество',
  unsafe_place: 'Небезопасное место',
  conflict: 'Конфликт или угроза',
  theft: 'Кража или порча имущества',
  follow: 'Преследование',
  data_leak: 'Утечка данных',
};

export const STATUS_LABEL: Record<IncidentStatus, string> = {
  new: 'Новое',
  in_progress: 'В работе',
  resolved: 'Закрыто',
};

export const ZONE_LABEL: Record<ZoneId, string> = {
  main: 'Главный корпус',
  lab: 'Лабораторный корпус',
  dorm: 'Общежитие',
  canteen: 'Столовая',
  sport: 'Спортзал',
  parking: 'Парковка',
  gate: 'Главный вход',
  park: 'Парк за кампусом',
};

function iso(daysAgo: number, hour = 10): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, (daysAgo * 7) % 60, 0, 0);
  return d.toISOString();
}

function seed(): State {
  const incidents: Incident[] = [
    {
      id: 'inc-1',
      title: 'Тёмный угол между парковкой и главным входом',
      category: 'unsafe_place',
      zone: 'parking',
      detail:
        'В 20:00 фонари над пешеходной дорожкой не горят, студенты идут вдоль машин. Просим починить два светильника.',
      anonymous: true,
      author: 'Студент',
      createdAt: iso(9),
      updatedAt: iso(4),
      status: 'in_progress',
      note: 'Заявка в АХО, электрик назначен на этой неделе.',
    },
    {
      id: 'inc-2',
      title: 'Фейковый «куратор» собирает деньги на курсы в Telegram',
      category: 'scam',
      zone: 'main',
      detail:
        'От имени деканата в чат группы пишут: оплата 15 000 тенге за сертификацию, ссылка на перевод. На странице оплаты просят код из SMS.',
      anonymous: false,
      author: 'Арман Н.',
      createdAt: iso(5),
      updatedAt: iso(2),
      status: 'resolved',
      note: 'Разослали предупреждение по групповым чатам, номер передан в киберполицию.',
    },
    {
      id: 'inc-3',
      title: 'Незнакомая машина крутится у общежития ночью',
      category: 'follow',
      zone: 'dorm',
      detail: 'Три ночи подряд машина стоит под окнами корпуса, люди снимают окна на телефон.',
      anonymous: true,
      author: 'Студентка',
      createdAt: iso(2),
      updatedAt: iso(2),
      status: 'new',
      note: '',
    },
    {
      id: 'inc-4',
      title: 'Пропал ноутбук из учебной аудитории',
      category: 'theft',
      zone: 'lab',
      detail: 'Оставил технику на 10 минут во время перерыва, сумка с ноутбуком исчезла с парты.',
      anonymous: false,
      author: 'Студент',
      createdAt: iso(14),
      updatedAt: iso(8),
      status: 'resolved',
      note: 'Проверили камеры, нашли владельца по видеозаписи, вопрос закрыт.',
    },
    {
      id: 'inc-5',
      title: 'Слив списка студентов с ИИН в общий чат',
      category: 'data_leak',
      zone: 'main',
      detail: 'В чате крутится таблица с ФИО, ИИН и телефонами, кто-то выгрузил её из внутренней системы.',
      anonymous: true,
      author: 'Студент',
      createdAt: iso(1),
      updatedAt: iso(1),
      status: 'new',
      note: '',
    },
  ];

  return {
    incidents,
    contacts: [
      { id: 'c-1', name: 'Айгерим (сестра)', phone: '+7 700 000 00 00', relation: 'семья' },
      { id: 'c-2', name: 'Данияр (однокурсник)', phone: '+7 701 111 11 11', relation: 'учёба' },
    ],
    alerts: [],
    reports: [
      {
        id: 'rep-1',
        at: iso(3),
        kind: 'link',
        value: 'kaspi-olushim.gld/pay',
        score: 88,
        comment: 'Пришло в групповой чат: «оплата рассрочки со скидкой».',
      },
    ],
    checks: [],
  };
}

function readState(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) {
      const fresh = seed();
      localStorage.setItem(KEY, JSON.stringify(fresh));
      return fresh;
    }
    return JSON.parse(raw) as State;
  } catch {
    return seed();
  }
}

function writeState(next: State): void {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* приватный режим браузера: работаем в памяти */
  }
  listeners.forEach((l) => l());
}

let state: State = typeof window === 'undefined' ? seed() : readState();
const listeners = new Set<() => void>();

export function getState(): State {
  return state;
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function uid(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

/* ---------- инциденты ---------- */

export function addIncident(input: {
  title: string;
  category: CategoryId;
  zone: ZoneId;
  detail: string;
  anonymous: boolean;
  author: string;
}): void {
  const now = new Date().toISOString();
  const item: Incident = {
    id: uid('inc'),
    title: input.title.trim(),
    category: input.category,
    zone: input.zone,
    detail: input.detail.trim(),
    anonymous: input.anonymous,
    author: input.anonymous ? 'анонимно' : input.author.trim() || 'студент',
    createdAt: now,
    updatedAt: now,
    status: 'new',
    note: '',
  };
  writeState({ ...state, incidents: [item, ...state.incidents] });
}

export function setIncidentStatus(id: string, status: IncidentStatus, note?: string): void {
  writeState({
    ...state,
    incidents: state.incidents.map((i) =>
      i.id === id
        ? { ...i, status, note: note !== undefined ? note : i.note, updatedAt: new Date().toISOString() }
        : i,
    ),
  });
}

/* ---------- контакты доверия ---------- */

export function addContact(input: TrustContact): void {
  if (state.contacts.length >= 3) return;
  writeState({ ...state, contacts: [...state.contacts, { ...input, id: uid('c') }] });
}

export function removeContact(id: string): void {
  writeState({ ...state, contacts: state.contacts.filter((c) => c.id !== id) });
}

/* ---------- тревоги ---------- */

export function logAlert(input: Omit<AlertLog, 'id' | 'at'>): void {
  writeState({
    ...state,
    alerts: [{ ...input, id: uid('al'), at: new Date().toISOString() }, ...state.alerts],
  });
}

/* ---------- проверки и жалобы ---------- */

export function addCheck(check: Omit<StoredCheck, 'id' | 'at'>): void {
  writeState({
    ...state,
    checks: [{ ...check, id: uid('ch'), at: new Date().toISOString() }, ...state.checks].slice(0, 20),
  });
}

export function addReport(input: Omit<FraudReport, 'id' | 'at'>): void {
  writeState({ ...state, reports: [{ ...input, id: uid('rep'), at: new Date().toISOString() }, ...state.reports] });
}

export function resetDemo(): void {
  writeState(seed());
}

/* ---------- производные цифры для статистики ---------- */

export function stats(s: State) {
  const open = s.incidents.filter((i) => i.status !== 'resolved');
  const resolved = s.incidents.filter((i) => i.status === 'resolved');
  const avgDays =
    resolved.length === 0
      ? 0
      : resolved.reduce((acc, i) => {
          const ms = new Date(i.updatedAt).getTime() - new Date(i.createdAt).getTime();
          return acc + ms / 86400000;
        }, 0) / resolved.length;

  const byCategory = s.incidents.reduce<Record<string, number>>((acc, i) => {
    acc[i.category] = (acc[i.category] ?? 0) + 1;
    return acc;
  }, {});
  const top = Object.entries(byCategory).sort((a, b) => b[1] - a[1]).slice(0, 3);

  return {
    total: s.incidents.length,
    open: open.length,
    resolved: resolved.length,
    avgDays,
    share: s.incidents.length ? Math.round((resolved.length / s.incidents.length) * 100) : 0,
    top,
    checks: s.checks.length,
    reports: s.reports.length,
    alerts: s.alerts.length,
  };
}
