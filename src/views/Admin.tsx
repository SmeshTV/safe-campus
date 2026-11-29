import { useState } from 'react';
import { CATEGORY_LABEL, STATUS_LABEL, ZONE_LABEL, resetDemo, setIncidentStatus, stats } from '../lib/store';
import type { IncidentStatus } from '../lib/store';
import { useStore } from '../lib/useStore';
import { LEVEL_RU, downloadCsv, fmtDate } from './shared';

export default function Admin() {
  const store = useStore();
  const s = stats(store);
  const [noteDraft, setNoteDraft] = useState<Record<string, string>>({});

  const counts = Object.keys(CATEGORY_LABEL).map((c) => store.incidents.filter((i) => i.category === c).length);
  const maxCount = Math.max(1, ...counts);

  function exportIncidents() {
    downloadCsv('safe-campus-incidents.csv', [
      ['id', 'заголовок', 'категория', 'зона', 'статус', 'анонимно', 'автор', 'создано', 'обновлено', 'комментарий'],
      ...store.incidents.map((i) => [
        i.id,
        i.title,
        CATEGORY_LABEL[i.category],
        ZONE_LABEL[i.zone],
        STATUS_LABEL[i.status],
        i.anonymous ? 'да' : 'нет',
        i.author,
        i.createdAt,
        i.updatedAt,
        i.note,
      ]),
    ]);
  }

  function exportReports() {
    downloadCsv('safe-campus-reports.csv', [
      ['дата', 'тип', 'значение', 'оценка риска', 'комментарий'],
      ...store.reports.map((r) => [r.at, r.kind, r.value, r.score, r.comment]),
    ]);
  }

  return (
    <>
      <div className="hero" style={{ gridTemplateColumns: 'minmax(0, 1fr)' }}>
        <div>
          <span className="kicker">Модуль 5 · панель университета</span>
          <h1>Панель безопасности кампуса</h1>
          <p className="lead">
            То, ради чего всё это собирается в одном месте: очередь заявок, статус, срок реакции, повторяющиеся точки и журнал жалоб на
            номера и ссылки. Панель показывает не «сколько жалоб», а «сколько закрыто и за сколько дней»: именно эта цифра оправдывает
            расходы на освещение, замок и рассылку.
          </p>
        </div>
      </div>

      <div className="grid g4" style={{ marginBottom: 16 }}>
        <div className="stat">
          <div className="n">{s.total}</div>
          <div className="l">всего обращений</div>
        </div>
        <div className="stat">
          <div className="n" style={{ color: 'var(--danger)' }}>
            {s.open}
          </div>
          <div className="l">в работе и без статуса</div>
        </div>
        <div className="stat">
          <div className="n" style={{ color: 'var(--accent)' }}>
            {s.share}%
          </div>
          <div className="l">закрыто</div>
        </div>
        <div className="stat">
          <div className="n">{s.avgDays ? s.avgDays.toFixed(1) : '—'}</div>
          <div className="l">средний срок до закрытия, дней</div>
        </div>
      </div>

      <div className="split wide">
        <div className="stack">
          <div className="card">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <h3 style={{ margin: 0 }}>Очередь инцидентов</h3>
              <div className="row">
                <button className="btn ghost" onClick={exportIncidents}>
                  CSV
                </button>
              </div>
            </div>
            <div className="table-shell">
              <table className="queue">
                <thead>
                  <tr>
                    <th>обращение</th>
                    <th style={{ width: 130 }}>статус</th>
                    <th style={{ width: 210 }}>решение</th>
                  </tr>
                </thead>
                <tbody>
                  {store.incidents.map((i) => (
                    <tr key={i.id}>
                      <td>
                        <b>{i.title}</b>
                        <div className="tiny muted">
                          {CATEGORY_LABEL[i.category]} · {i.anonymous ? 'анонимно' : i.author} · {ZONE_LABEL[i.zone]} · {fmtDate(i.createdAt)}
                        </div>
                      </td>
                      <td>
                        <select
                          value={i.status}
                          onChange={(e) => setIncidentStatus(i.id, e.target.value as IncidentStatus, noteDraft[i.id] ?? i.note)}
                        >
                          {(Object.keys(STATUS_LABEL) as IncidentStatus[]).map((st) => (
                            <option key={st} value={st}>
                              {STATUS_LABEL[st]}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <input
                          value={noteDraft[i.id] ?? i.note}
                          onChange={(e) => setNoteDraft({ ...noteDraft, [i.id]: e.target.value })}
                          placeholder="что сделано"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <h3 style={{ margin: 0 }}>Жалобы на номера и ссылки</h3>
              <button className="btn ghost" onClick={exportReports}>
                CSV
              </button>
            </div>
            {store.reports.length === 0 ? (
              <p className="tiny muted" style={{ margin: 0 }}>
                Пусто. Студенты добавляют сюда номера обзвона и фишинговые адреса из чекера.
              </p>
            ) : (
              <ul className="clean">
                {store.reports.map((r) => (
                  <li key={r.id}>
                    <div className="row" style={{ justifyContent: 'space-between', gap: 10 }}>
                      <span>
                        <span className={`pill ${r.score >= 60 ? 'high' : r.score >= 30 ? 'medium' : 'low'}`}>{r.score}</span>{' '}
                        <code className="k">{r.value}</code>
                      </span>
                      <span className="tiny muted">
                        {r.kind} · {fmtDate(r.at)}
                      </span>
                    </div>
                    {r.comment && <div className="tiny muted">{r.comment}</div>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="stack">
          <div className="card">
            <h3>Где повторяется</h3>
            {(Object.keys(CATEGORY_LABEL) as (keyof typeof CATEGORY_LABEL)[]).map((c) => {
              const n = store.incidents.filter((i) => i.category === c).length;
              const pct = store.incidents.length ? Math.round((n / store.incidents.length) * 100) : 0;
              return (
                <div className="bar-row" key={c}>
                  <span>{CATEGORY_LABEL[c]}</span>
                  <span className="bar-track">
                    <span className="bar-fill" style={{ width: `${pct}%` }} />
                  </span>
                  <b>{n}</b>
                </div>
              );
            })}
            <p className="tiny muted" style={{ marginBottom: 0 }}>
              Максимум в категории для масштаба: {maxCount}. Повод для решения это не одна заявка, а повторяемость в одной зоне.
            </p>
          </div>

          <div className="card">
            <h3>Проверки студентов</h3>
            {store.checks.length === 0 ? (
              <p className="tiny muted" style={{ margin: 0 }}>
                История проверок пуста: откройте чекер, прогоните пару кейсов, и здесь появятся записи с оценкой риска.
              </p>
            ) : (
              <ul className="clean">
                {store.checks.slice(0, 8).map((c) => (
                  <li key={c.id} className="row" style={{ justifyContent: 'space-between', gap: 10 }}>
                    <span className="tiny">{c.summary || 'без текста'}</span>
                    <span className={`pill ${c.level}`}>
                      {c.score} · {LEVEL_RU[c.level]}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="card">
            <h3>Журнал тревог</h3>
            {store.alerts.length === 0 ? (
              <p className="tiny muted" style={{ margin: 0 }}>
                Сработок не было. В демо журнал локальный, в бою эти записи видят дежурный кампуса и доверенные контакты.
              </p>
            ) : (
              <ul className="clean">
                {store.alerts.map((a) => (
                  <li key={a.id} className="tiny">
                    {fmtDate(a.at)} · {a.silent ? 'тихий' : 'голосовой'} ·{' '}
                    {a.coords ? `${a.coords.lat.toFixed(4)}, ${a.coords.lng.toFixed(4)}` : 'без координат'}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="card stack">
            <h3>Что закрываем на проде</h3>
            <ul className="clean tiny">
              <li>Авторизация через университетский аккаунт, роль «студент», «куратор», «служба безопасности», «администратор».</li>
              <li>Серверная часть: заявки и журнал в базе, а не в браузере, иначе история теряется при смене устройства.</li>
              <li>Уведомления: Telegram-бот дежурному кампуса и SMS-шлюз кругу доверия, с подтверждением получения.</li>
              <li>Модерация анонимных сообщений: фильтр оскорблений и проверка на вымышленные точки, иначе карта превращается в свалку.</li>
              <li>Экспорт отчёта в конце семестра: сколько точек закрыто, средний срок, самые проблемные зоны.</li>
            </ul>
            <button className="btn ghost" onClick={resetDemo}>
              Вернуть демо-данные
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
