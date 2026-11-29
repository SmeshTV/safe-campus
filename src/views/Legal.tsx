import { useState } from 'react';
import { CONTACTS, PLAYBOOKS, FACTS } from '../data/legal';
import type { PlaybookCase } from '../data/legal';

const TAGS = [...new Set(PLAYBOOKS.flatMap((p) => p.tags))];

export default function Legal() {
  const [open, setOpen] = useState<string>(PLAYBOOKS[1]?.id ?? PLAYBOOKS[0].id);
  const [tag, setTag] = useState<string>('all');
  const [q, setQ] = useState('');

  const list = PLAYBOOKS.filter(
    (p) =>
      (tag === 'all' || p.tags.includes(tag)) &&
      (!q.trim() || `${p.title} ${p.situation} ${p.steps.join(' ')}`.toLowerCase().includes(q.toLowerCase())),
  );

  return (
    <>
      <div className="hero" style={{ gridTemplateColumns: 'minmax(0, 1fr)' }}>
        <div>
          <span className="kicker">Модуль 4 · куда обращаться</span>
          <h1>Правовые алгоритмы для студента</h1>
          <p className="lead">
            Девять ситуаций, в которых студент теряет деньги, время или здоровье из-за того, что не знает порядок действий. Каждый кейс
            это не «будьте осторожны», а последовательность: кому звонить, что говорить, какие доказательства держать, в какой срок.
            Источники официальные: antifraud.kz, eGov.kz, сайты вуза.
          </p>
        </div>
      </div>

      <div className="grid g4" style={{ marginBottom: 16 }}>
        {FACTS.map((f) => (
          <div className="stat" key={f.n}>
            <div className="n">{f.n}</div>
            <div className="l">{f.l}</div>
          </div>
        ))}
      </div>

      <div className="split">
        <div className="stack">
          <div className="card">
            <label className="f" htmlFor="lq">
              Найти ситуацию
            </label>
            <input id="lq" value={q} onChange={(e) => setQ(e.target.value)} placeholder="перевёл деньги, звонят из банка, слили иин" />
            <div className="chips" style={{ marginTop: 11 }}>
              <button className="chip" onClick={() => setTag('all')} style={tag === 'all' ? { borderStyle: 'solid', color: 'var(--accent-ink)' } : undefined}>
                все темы
              </button>
              {TAGS.map((t) => (
                <button key={t} className="chip" onClick={() => setTag(t)} style={tag === t ? { borderStyle: 'solid', color: 'var(--accent-ink)' } : undefined}>
                  {t}
                </button>
              ))}
            </div>
          </div>

          {list.map((p) => (
            <Case key={p.id} item={p} expanded={open === p.id} onToggle={() => setOpen(open === p.id ? '' : p.id)} />
          ))}
          {list.length === 0 && <p className="note">Ничего не найдено по запросу «{q}». Снимите фильтр по тегу.</p>}
        </div>

        <div className="stack">
          <div className="card">
            <h3>Номера, которые стоит держать в быстром наборе</h3>
            <ul className="clean">
              {CONTACTS.map((c) => (
                <li key={c.label}>
                  <div className="row" style={{ justifyContent: 'space-between', gap: 12 }}>
                    <span>
                      <b>{c.value}</b> · {c.label}
                    </span>
                    {c.tel.startsWith('tel:') && c.tel.length > 4 && (
                      <a className="btn ghost" href={c.tel} style={{ padding: '8px 12px', fontSize: 13 }}>
                        Позвонить
                      </a>
                    )}
                  </div>
                  {c.note && <div className="tiny muted">{c.note}</div>}
                </li>
              ))}
            </ul>
          </div>

          <div className="card">
            <h3>Как это встроить в жизнь кампуса</h3>
            <ol className="steps">
              <li>Первая линия: студент проверяет сообщение в чекере и читает кейс, не выходя из приложения.</li>
              <li>Вторая линия: жалоба уходит админу кампуса, он видит журнал и привязывает точку на карте.</li>
              <li>Третья линия: обращение в банк, на 116 и в полицию, с уже собранными доказательствами.</li>
              <li>Замыкание цикла: повторяющиеся точки становятся основанием для освещения, замка, камеры или рассылки по потоку.</li>
            </ol>
          </div>

          <div className="note warn">
            Платформа не заменяет юриста и не подаёт заявление за вас. Она сокращает путь от «мне страшно и я не понимаю» до конкретного
            номера и конкретного списка действий.
          </div>
        </div>
      </div>
    </>
  );
}

function Case({ item, expanded, onToggle }: { item: PlaybookCase; expanded: boolean; onToggle: () => void }) {
  return (
    <div className={`card ${expanded ? 'active' : ''}`}>
      <button
        onClick={onToggle}
        style={{ all: 'unset', cursor: 'pointer', display: 'block', width: '100%' }}
        aria-expanded={expanded}
      >
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <h3 style={{ margin: 0 }}>{item.title}</h3>
          <span className="pill gray">{expanded ? 'свернуть' : 'открыть'}</span>
        </div>
        <p className="muted" style={{ marginTop: 6 }}>
          {item.situation}
        </p>
      </button>

      {expanded && (
        <div className="stack" style={{ marginTop: 12 }}>
          <div>
            <p className="tiny" style={{ margin: '0 0 6px' }}>
              Порядок действий · {item.steps.length} шага
            </p>
            <ol className="steps">
              {item.steps.map((s, idx) => (
                <li key={idx}>{s}</li>
              ))}
            </ol>
          </div>

          <div className="chips">
            {item.contacts.map((c) => (
              <a key={c.value + c.label} className="chip" href={c.tel}>
                {c.value} · {c.label}
              </a>
            ))}
          </div>

          <p className="tiny">
            <b>Срок:</b> {item.deadline}
          </p>
          <p className="tiny muted">
            Источник: {item.source} ·{' '}
            <a href={item.sourceUrl} target="_blank" rel="noreferrer">
              {item.sourceUrl.replace('https://', '')}
            </a>
          </p>
        </div>
      )}
    </div>
  );
}
