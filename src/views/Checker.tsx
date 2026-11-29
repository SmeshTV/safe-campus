import { useState } from 'react';
import { analyze } from '../lib/engine';
import type { Verdict } from '../lib/engine';
import { addCheck, addReport } from '../lib/store';
import { SAMPLES, type Sample } from '../data/samples';
import { LevelPill, Meter, copyText, fmtDate } from './shared';
import { TRUSTED_NUMBERS } from '../data/signals';

function readPreset(): Sample | null {
  if (typeof window === 'undefined') return null;
  const query = window.location.hash.split('?')[1];
  if (!query) return null;
  const id = new URLSearchParams(query).get('s');
  return SAMPLES.find((s) => s.id === id) ?? null;
}

export default function Checker() {
  const preset = readPreset();
  const [text, setText] = useState(preset?.text ?? '');
  const [link, setLink] = useState('');
  const [phone, setPhone] = useState(preset?.phone ?? '');
  const [verdict, setVerdict] = useState<Verdict | null>(() =>
    preset ? analyze({ text: preset.text, links: [], phone: preset.phone }) : null,
  );
  const [flagged, setFlagged] = useState<string | null>(null);

  function run() {
    const v = analyze({ text, links: link ? [link] : [], phone });
    setVerdict(v);
    setFlagged(null);
    addCheck({
      score: v.score,
      level: v.level,
      summary: (text || link || phone).slice(0, 90).replace(/\s+/g, ' '),
    });
  }

  function report() {
    if (!verdict) return;
    const kind = phone ? 'phone' : link || extractFirstLink() ? 'link' : 'text';
    const value = phone || link || extractFirstLink() || text.slice(0, 120);
    addReport({ kind, value, score: verdict.score, comment: text.slice(0, 160) });
    setFlagged('Жалоба добавлена в журнал админ-панели. Обязательно продублируйте её на 116, там её примут в работу');
  }

  function extractFirstLink(): string {
    const m = text.match(/[a-z0-9-]+\.[a-z]{2,}(\/\S*)?/i);
    return m ? m[0] : '';
  }

  async function copyReport() {
    if (!verdict) return;
    const lines = [
      'Разбор сообщения — платформа «Қауіпсіз кампус»',
      `Оценка риска: ${verdict.score}/100 (${verdict.level === 'high' ? 'высокий' : verdict.level === 'medium' ? 'средний' : 'низкий'})`,
      verdict.headline,
      '',
      'Найденные признаки:',
      ...verdict.findings.map((f, i) => `${i + 1}. ${f.title}. ${f.detail}`),
      '',
      'Что делать:',
      ...verdict.actions.map((a, i) => `${i + 1}. ${a}`),
      '',
      'Номера для проверки: ' + TRUSTED_NUMBERS.map((t) => `${t.value} (${t.label})`).join(', '),
    ];
    const ok = await copyText(lines.join('\n'));
    setFlagged(ok ? 'Разбор скопирован, можно вставить в чат группы' : 'Браузер не дал доступ к буферу, выделите текст вручную');
  }

  return (
    <>
      <div className="hero" style={{ gridTemplateColumns: 'minmax(0, 1fr)' }}>
        <div>
          <span className="kicker">Модуль 1 · проверка сообщения</span>
          <h1>Чекер мошеннических сообщений и ссылок</h1>
          <p className="lead">
            Вставьте SMS, письмо или сообщение из чата, добавьте ссылку и номер звонившего. Движок проходит по правилам, которые собраны из
            памяток Антифрод-центра НБ РК, и показывает не только вердикт, но и причину: какой именно признак сработал и что делать дальше.
            Всё считается в браузере, сообщение никуда не отправляется.
          </p>
        </div>
      </div>

      <div className="split">
        <div className="card stack">
          <div>
            <label className="f" htmlFor="msg">
              Текст сообщения
            </label>
            <textarea
              id="msg"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Например: «Срочно подтвердите перевод, назовите код из смс, иначе счёт заблокируем»"
            />
          </div>
          <div className="grid g2">
            <div>
              <label className="f" htmlFor="link">
                Ссылка
              </label>
              <input id="link" value={link} onChange={(e) => setLink(e.target.value)} placeholder="kaspi-olushim.gld/pay" />
            </div>
            <div>
              <label className="f" htmlFor="phone">
                Номер звонившего
              </label>
              <input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+7 7xx xxx xx xx или 116" />
            </div>
          </div>
          <div className="row">
            <button className="btn" onClick={run} disabled={!text && !link && !phone}>
              Проверить
            </button>
            <button
              className="btn ghost"
              onClick={() => {
                setText('');
                setLink('');
                setPhone('');
                setVerdict(null);
                setFlagged(null);
              }}
            >
              Очистить
            </button>
            {verdict && (
              <>
                <button className="btn ghost" onClick={copyReport}>
                  Копировать разбор
                </button>
                <button className="btn danger" onClick={report}>
                  Пожаловаться
                </button>
              </>
            )}
          </div>
          <div>
            <p className="tiny" style={{ margin: '0 0 7px' }}>
              Готовые кейсы для демонстрации
            </p>
            <div className="chips">
              {SAMPLES.map((s) => (
                <button
                  key={s.id}
                  className="chip"
                  onClick={() => {
                    setText(s.text);
                    setPhone(s.phone);
                    setLink('');
                    setVerdict(analyze({ text: s.text, links: [], phone: s.phone }));
                    setFlagged(null);
                  }}
                >
                  {s.name}
                </button>
              ))}
            </div>
          </div>
          {flagged && <p className="note">{flagged}</p>}
        </div>

        <div className="card stack">
          {!verdict && (
            <>
              <h3>Как читать результат</h3>
              <ul className="clean">
                <li>
                  <b>60-97</b> — высокий риск. Не открывать ссылку, не отвечать, звонить 116, если деньги уже ушли.
                </li>
                <li>
                  <b>30-59</b> — средний риск. Проверить по независимому каналу, ничего не оплачивать из сообщения.
                </li>
                <li>
                  <b>2-29</b> — низкий риск. Признаков не найдено, но правило про код из SMS остаётся в силе.
                </li>
              </ul>
              <p className="tiny muted">
                Оценка складывается из взвешенных признаков: домен и зона, подмена букв в названии бренда, просьба назвать код или CVV,
                легенда про «безопасный счёт», удалённый доступ, давление временем, запрет рассказывать, предоплата, схема дропперства.
                Официальный домен и короткий госномер снимают баллы.
              </p>
              <p className="note warn">
                Прототип считает по правилам, без обращения к базам банка. Он не знает, кому принадлежит номер, и не проверяет сайт на
                вредоносный код. Его задача объяснить студенту, на что смотреть, прежде чем отвечать.
              </p>
            </>
          )}

          {verdict && (
            <>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <div>
                  <span className="score-big" style={{ color: verdict.level === 'high' ? 'var(--danger)' : verdict.level === 'medium' ? 'var(--warn)' : 'var(--accent)' }}>
                    {verdict.score}
                  </span>
                  <span className="muted"> / 100</span>
                </div>
                <LevelPill level={verdict.level} />
              </div>
              <Meter score={verdict.score} level={verdict.level} />
              <p style={{ margin: 0 }}>
                <b>{verdict.headline}</b>
              </p>

              {verdict.links.length > 0 && (
                <div>
                  <p className="tiny" style={{ margin: '4px 0 6px' }}>
                    Разбор ссылок
                  </p>
                  <ul className="clean">
                    {verdict.links.map((l) => (
                      <li key={l.raw}>
                        <code className="k">{l.domain}</code>{' '}
                        <span className="pill gray" style={{ marginLeft: 6 }}>
                          {l.suspicious ? 'подозрительно' : 'чисто'}
                        </span>
                        <div className="tiny muted">{l.reason}</div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div>
                <p className="tiny" style={{ margin: '4px 0 8px' }}>
                  Почему такой вердикт · {verdict.findings.length}
                </p>
                <div className="stack">
                  {verdict.findings.map((f) => (
                    <div key={f.id} className={`finding ${f.severity}`}>
                      <b>
                        {f.title}{' '}
                        <span className="tiny muted">{f.points > 0 ? `+${f.points}` : f.points}</span>
                      </b>
                      <span className="muted">{f.detail}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <p className="tiny" style={{ margin: '4px 0 6px' }}>
                  Порядок действий
                </p>
                <ol className="steps">
                  {verdict.actions.map((a) => (
                    <li key={a}>{a}</li>
                  ))}
                </ol>
              </div>

              <p className="tiny muted">
                Проверка сохранена в истории в {fmtDate(new Date().toISOString())}, журнал смотрит панель университета.
              </p>
            </>
          )}
        </div>
      </div>
    </>
  );
}
