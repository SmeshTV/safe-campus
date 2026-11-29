import { useMemo, useState } from 'react';
import { CATEGORY_LABEL, STATUS_LABEL, ZONE_LABEL, addIncident, setIncidentStatus } from '../lib/store';
import type { CategoryId, Incident, IncidentStatus, ZoneId } from '../lib/store';
import { useStore } from '../lib/useStore';
import { PARK_NOTE, ZONES, dotFor } from '../data/campus';
import { CATEGORY_PLAYBOOK, PLAYBOOKS } from '../data/legal';
import { daysAgo, fmtDate } from './shared';

const STATUS_COLOR: Record<IncidentStatus, string> = {
  new: 'var(--danger)',
  in_progress: 'var(--warn)',
  resolved: 'var(--accent)',
};

export default function IncidentMap() {
  const store = useStore();
  const [zone, setZone] = useState<ZoneId | 'all'>('all');
  const [category, setCategory] = useState<CategoryId | 'all'>('all');
  const [status, setStatus] = useState<IncidentStatus | 'all'>('all');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [form, setForm] = useState({ title: '', detail: '', anonymous: true, author: '' });
  const [error, setError] = useState('');

  const list = useMemo(
    () =>
      store.incidents.filter(
        (i) =>
          (zone === 'all' || i.zone === zone) &&
          (category === 'all' || i.category === category) &&
          (status === 'all' || i.status === status) &&
          (!query.trim() || `${i.title} ${i.detail}`.toLowerCase().includes(query.toLowerCase())),
      ),
    [store.incidents, zone, category, status, query],
  );

  const current = store.incidents.find((i) => i.id === selected) ?? null;

  const dots = useMemo(() => {
    const counter = new Map<ZoneId, number>();
    return list.map((i) => {
      const n = counter.get(i.zone) ?? 0;
      counter.set(i.zone, n + 1);
      return { incident: i, ...dotFor(i.zone, n) };
    });
  }, [list]);

  function submit() {
    if (form.title.trim().length < 6) {
      setError('Напишите коротко и по делу: что и где произошло, минимум 6 символов.');
      return;
    }
    addIncident({
      title: form.title,
      detail: form.detail,
      anonymous: form.anonymous,
      author: form.author,
      category: category === 'all' ? 'unsafe_place' : category,
      zone: zone === 'all' ? 'main' : zone,
    });
    setForm({ title: '', detail: '', anonymous: true, author: '' });
    setError('');
  }

  return (
    <>
      <div className="hero" style={{ gridTemplateColumns: 'minmax(0, 1fr)' }}>
        <div>
          <span className="kicker">Модуль 3 · карта инцидентов</span>
          <h1>Анонимная карта небезопасных мест кампуса</h1>
          <p className="lead">
            Студент отмечает точку: тёмный угол, сломанный замок, место, где ждут после пар, группа, где ходит фейковый «куратор».
            Администрация видит не разрозненные жалобы в чатах, а накопленную картину: где повторяется и сколько дней заявка без статуса.
            Сообщения анонимны по умолчанию, авторство остается только тем, кто хочет указать имя.
          </p>
        </div>
      </div>

      <div className="map-shell">
        <div className="card">
          <svg className="campus" viewBox="0 0 720 500" role="img" aria-label="Схема кампуса с инцидентами">
            <rect x="0" y="0" width="720" height="500" fill="#fbfcfa" />
            {ZONES.map((z) => (
              <g key={z.id}>
                <rect
                  className={`zone ${zone === z.id ? 'sel' : ''}`}
                  x={z.x}
                  y={z.y}
                  width={z.w}
                  height={z.h || 34}
                  rx={z.kind === 'building' ? 8 : 14}
                  onClick={() => setZone(zone === z.id ? 'all' : z.id)}
                />
                <text x={z.x + 10} y={z.y + 20}>
                  {z.short}
                </text>
              </g>
            ))}
            <text x="40" y="496" style={{ fill: 'var(--ink-soft)' }}>
              {PARK_NOTE}
            </text>
            {dots.map(({ incident, cx, cy }) => (
              <circle
                key={incident.id}
                className={`dot ${selected === incident.id ? 'sel' : ''}`}
                cx={cx}
                cy={cy}
                r={selected === incident.id ? 10 : 7.5}
                fill={STATUS_COLOR[incident.status]}
                fillOpacity={0.85}
                onClick={() => setSelected(incident.id)}
              >
                <title>{`${CATEGORY_LABEL[incident.category]} · ${incident.title}`}</title>
              </circle>
            ))}
          </svg>

          <div className="legend" style={{ marginTop: 10 }}>
            {(Object.keys(STATUS_COLOR) as IncidentStatus[]).map((s) => (
              <span key={s}>
                <i className="swatch" style={{ background: STATUS_COLOR[s] }} />
                {STATUS_LABEL[s]}
              </span>
            ))}
            <span className="tiny">{list.length} из {store.incidents.length} записей</span>
            <button className="btn ghost" style={{ marginLeft: 'auto', padding: '6px 12px', fontSize: 13 }} onClick={() => setZone('all')}>
              Сбросить карту
            </button>
          </div>
        </div>

        <div className="stack">
          <div className="card stack">
            <div>
              <label className="f" htmlFor="q">
                Поиск
              </label>
              <input id="q" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="свет, замок, чат, общежитие" />
            </div>
            <div className="grid g2">
              <div>
                <label className="f" htmlFor="cat">
                  Категория
                </label>
                <select id="cat" value={category} onChange={(e) => setCategory(e.target.value as CategoryId)}>
                  <option value="all">все категории</option>
                  {(Object.keys(CATEGORY_LABEL) as CategoryId[]).map((c) => (
                    <option key={c} value={c}>
                      {CATEGORY_LABEL[c]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="f" htmlFor="st">
                  Статус
                </label>
                <select id="st" value={status} onChange={(e) => setStatus(e.target.value as IncidentStatus | 'all')}>
                  <option value="all">любые</option>
                  {(Object.keys(STATUS_LABEL) as IncidentStatus[]).map((s) => (
                    <option key={s} value={s}>
                      {STATUS_LABEL[s]}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="f" htmlFor="zl">
                Зона
              </label>
              <select id="zl" value={zone} onChange={(e) => setZone(e.target.value as ZoneId | 'all')}>
                <option value="all">весь кампус</option>
                {ZONES.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {current && <IncidentCard incident={current} />}

          <div className="card stack">
            <h3>Сообщить о точке</h3>
            <p className="tiny muted" style={{ marginTop: 0 }}>
              Форма та же, что и в карте: категория берётся из выбранного фильтра, зона из выбранного корпуса. Опишите так, чтобы место
              нашли без звонка вам.
            </p>
            <div>
              <label className="f" htmlFor="t">
                Что произошло
              </label>
              <input id="t" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Не горят фонари у парковки" />
            </div>
            <div>
              <label className="f" htmlFor="d">
                Подробности
              </label>
              <textarea id="d" value={form.detail} onChange={(e) => setForm({ ...form, detail: e.target.value })} placeholder="Время, ориентир, как давно повторяется" />
            </div>
            <div className="row">
              <label className="row tiny" style={{ gap: 7 }}>
                <input
                  id="an"
                  type="checkbox"
                  style={{ width: 18 }}
                  checked={form.anonymous}
                  onChange={(e) => setForm({ ...form, anonymous: e.target.checked })}
                />
                <span>анонимно</span>
              </label>
              {!form.anonymous && (
                <div style={{ minWidth: 200, flex: 1 }}>
                  <input value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} placeholder="как вас подписать" />
                </div>
              )}
            </div>
            {error && <p className="note danger">{error}</p>}
            <div className="row">
              <button className="btn" onClick={submit}>
                Добавить на карту
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function IncidentCard({ incident }: { incident: Incident }) {
  const playbook = (CATEGORY_PLAYBOOK[incident.category] ?? []).map((id) => PLAYBOOKS.find((p) => p.id === id)).filter(Boolean);
  return (
    <div className="card active">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <span className={`pill ${incident.status === 'new' ? 'high' : incident.status === 'in_progress' ? 'medium' : 'low'}`}>
          {STATUS_LABEL[incident.status]}
        </span>
        <span className="pill gray">{CATEGORY_LABEL[incident.category]}</span>
      </div>
      <h3 style={{ marginTop: 10 }}>{incident.title}</h3>
      <p className="muted" style={{ marginTop: 0 }}>
        {incident.detail}
      </p>
      <p className="tiny">
        {ZONE_LABEL[incident.zone]} · {incident.anonymous ? 'анонимно' : incident.author} · создано {fmtDate(incident.createdAt)},{' '}
        {daysAgo(incident.createdAt)}
      </p>
      {incident.note && <p className="note">{incident.note}</p>}
      {playbook.length > 0 && (
        <div>
          <p className="tiny" style={{ margin: '6px 0' }}>
            Алгоритм действий по этому типу:
          </p>
          <div className="chips">
            {playbook.map((p) => (
              <a key={p!.id} className="chip" href="#/legal">
                {p!.title}
              </a>
            ))}
          </div>
        </div>
      )}
      <div className="grid g3" style={{ marginTop: 12 }}>
        {(Object.keys(STATUS_LABEL) as IncidentStatus[]).map((s) => (
          <button key={s} className={`btn ${s === incident.status ? '' : 'ghost'}`} onClick={() => setIncidentStatus(incident.id, s)}>
            {STATUS_LABEL[s]}
          </button>
        ))}
      </div>
    </div>
  );
}
