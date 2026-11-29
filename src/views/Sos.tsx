import { useEffect, useRef, useState } from 'react';
import { ZONE_LABEL } from '../lib/store';
import type { TrustContact, ZoneId } from '../lib/store';
import { addContact, logAlert, removeContact } from '../lib/store';
import { useStore } from '../lib/useStore';
import { ZONES } from '../data/campus';
import { fmtDate } from './shared';
import { copyText } from './shared';

const HOLD_MS = 2600;

export default function Sos() {
  const store = useStore();
  const [count, setCount] = useState(3);
  const [holding, setHolding] = useState(false);
  const [zone, setZone] = useState<ZoneId>('main');
  const [silent, setSilent] = useState(false);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [geoState, setGeoState] = useState<'idle' | 'wait' | 'ok' | 'deny'>('idle');
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState('');
  const [who, setWho] = useState('Арман, КБТУ');
  const [draft, setDraft] = useState<TrustContact>({ id: '', name: '', phone: '', relation: '' });
  const timer = useRef<number | null>(null);

  useEffect(() => () => stopHold(), []);

  function stopHold() {
    if (timer.current !== null) {
      window.clearInterval(timer.current);
      timer.current = null;
    }
    setHolding(false);
    setCount(3);
  }

  function startHold() {
    if (store.contacts.length === 0) {
      setNotice('Добавьте хотя бы один контакт доверия, иначе тревога никуда не уйдёт.');
      return;
    }
    setNotice('');
    setHolding(true);
    setCount(3);
    const started = Date.now();
    timer.current = window.setInterval(() => {
      const left = 3 - Math.floor((Date.now() - started) / (HOLD_MS / 3));
      if (left <= 0) {
        stopHold();
        fire();
      } else {
        setCount(left);
      }
    }, 120);
  }

  function fire() {
    const where = ZONE_LABEL[zone];
    const loc = coords ? `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}` : 'координаты не определены';
    const body = `ТРЕВОГА. ${who}. Место: ${where}. ${loc}. ${
      silent ? 'Не звони, напиши, что слышишь. Я не могу говорить.' : 'Позвони мне и, если не отвечу 3 раза, звони 112.'
    } Время: ${new Date().toLocaleTimeString('ru-RU')}.`;
    setMessage(body);
    logAlert({
      silent,
      coords,
      message: body,
      contacts: store.contacts.map((c) => c.name),
    });
    setNotice('Тревога зафиксирована в журнале. Отправьте сообщение контактам кнопками ниже, браузер не шлёт SMS без вас.');
  }

  function askGeo() {
    if (!navigator.geolocation) {
      setGeoState('deny');
      setNotice('Браузер не поддерживает геолокацию, укажите зону вручную.');
      return;
    }
    setGeoState('wait');
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setCoords({ lat: p.coords.latitude, lng: p.coords.longitude });
        setGeoState('ok');
      },
      () => {
        setGeoState('deny');
        setNotice('Доступ к геолокации не дан. Тревога всё равно работает: место подставляется по выбранной зоне кампуса.');
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }

  function saveContact() {
    if (!draft.name.trim() || !draft.phone.trim()) return;
    if (store.contacts.length >= 3) {
      setNotice('Три контакта максимум: это те, кто реально может приехать или позвонить за минуту.');
      return;
    }
    addContact({ ...draft, id: `c-${Math.random().toString(36).slice(2, 7)}`, name: draft.name.trim(), phone: draft.phone.trim() });
    setDraft({ id: '', name: '', phone: '', relation: '' });
  }

  const callables = [
    { n: '112', l: 'Единая служба реагирования', d: 'угроза жизни, драка, пожар' },
    { n: '102', l: 'Полиция', d: 'преследование, кража, угрозы' },
    { n: '116', l: 'Антифрод-центр', d: 'если увели на деньги' },
  ];

  return (
    <>
      <div className="hero" style={{ gridTemplateColumns: 'minmax(0, 1fr)' }}>
        <div>
          <span className="kicker">Модуль 2 · тревожная кнопка</span>
          <h1>Кнопка SOS с кругом доверия</h1>
          <p className="lead">
            Удержание две с половиной секунды защищает от ложного нажатия в кармане. Тревога собирает зону кампуса, координаты и тихий
            режим, кладёт их в готовое сообщение и показывает, кому оно уйдёт. SMS и звонки отправляет человек, а не приложение, зато за
            секунды, без поиска контактов.
          </p>
        </div>
      </div>

      <div className="sos-shell">
        <div className="card">
          <button
            className="sos-btn"
            onPointerDown={startHold}
            onPointerUp={stopHold}
            onPointerLeave={stopHold}
            onPointerCancel={stopHold}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') startHold();
            }}
            onKeyUp={(e) => {
              if (e.key === 'Enter' || e.key === ' ') stopHold();
            }}
            aria-label="Удерживайте для тревоги"
          >
            {holding ? (
              <>
                <span className="sos-count">{count}</span>
                <span style={{ display: 'block', fontSize: 15 }}>держите, не отпускайте</span>
              </>
            ) : (
              <>
                <span style={{ fontSize: 34 }}>SOS</span>
                <span style={{ display: 'block', fontSize: 15 }}>удерживайте 2,5 секунды</span>
              </>
            )}
          </button>

          <div className="stack" style={{ marginTop: 14 }}>
            <div className="grid g2">
              <div>
                <label className="f" htmlFor="who">
                  Кого вызывать
                </label>
                <input id="who" value={who} onChange={(e) => setWho(e.target.value)} placeholder="имя, вуз, корпус" />
              </div>
              <div>
                <label className="f" htmlFor="zone">
                  Где я сейчас
                </label>
                <select id="zone" value={zone} onChange={(e) => setZone(e.target.value as ZoneId)}>
                  {ZONES.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="row">
              <button className="btn ghost" onClick={askGeo} type="button">
                {geoState === 'ok' ? 'Координаты взяты' : geoState === 'wait' ? 'Определяю…' : 'Взять геолокацию'}
              </button>
              <button className="btn ghost" onClick={() => setSilent((s) => !s)} type="button">
                {silent ? 'Тихий режим включён' : 'Тихий режим выключен'}
              </button>
            </div>
            {coords && (
              <p className="tiny muted">
                Широта <code className="k">{coords.lat.toFixed(5)}</code>, долгота <code className="k">{coords.lng.toFixed(5)}</code>
                {' · '}точность определяет браузер, в помещении она обычно до нескольких десятков метров
              </p>
            )}
            <p className="tiny muted">
              Тихий режим просит контакты не звонить, а писать: подходит, если человек рядом с тем, кого боится, и не может говорить
              вслух.
            </p>
            {notice && <p className="note warn">{notice}</p>}
          </div>
        </div>

        <div className="stack">
          <div className="card">
            <h3>Круг доверия</h3>
            <p className="tiny muted" style={{ marginTop: 0 }}>
              Три человека, которые приедут или перезвонят быстрее всех. Это не «все однокурсники», а тот короткий список, который реально
              помогает.
            </p>
            <ul className="clean">
              {store.contacts.map((c) => (
                <li key={c.id} className="row" style={{ justifyContent: 'space-between' }}>
                  <span>
                    <b>{c.name}</b> <span className="tiny muted">{c.relation}</span>
                    <br />
                    <code className="k">{c.phone}</code>
                  </span>
                  <span className="row">
                    <a className="btn ghost" href={`sms:${c.phone.replace(/[^\d+]/g, '')}?body=${encodeURIComponent(message || 'Проверка круга доверия: пришли, где я, и позвони мне')}`}>
                      Написать
                    </a>
                    <button className="btn ghost" onClick={() => removeContact(c.id)}>
                      Убрать
                    </button>
                  </span>
                </li>
              ))}
              {store.contacts.length === 0 && <li className="muted">Список пуст, добавьте первого человека ниже.</li>}
            </ul>

            {store.contacts.length < 3 && (
              <div className="grid g3" style={{ marginTop: 12 }}>
                <div>
                  <label className="f" htmlFor="cn">
                    Имя
                  </label>
                  <input id="cn" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Кто приедет" />
                </div>
                <div>
                  <label className="f" htmlFor="cp">
                    Телефон
                  </label>
                  <input id="cp" value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} placeholder="+7 7xx xxx xx xx" />
                </div>
                <div>
                  <label className="f" htmlFor="cr">
                    Кем приходится
                  </label>
                  <input id="cr" value={draft.relation} onChange={(e) => setDraft({ ...draft, relation: e.target.value })} placeholder="семья, поток, сосед" />
                </div>
              </div>
            )}
            {store.contacts.length < 3 && (
              <div className="row" style={{ marginTop: 10 }}>
                <button className="btn" onClick={saveContact}>
                  Добавить в круг
                </button>
              </div>
            )}
          </div>

          <div className="card">
            <h3>Быстрые вызовы</h3>
            <div className="grid g3">
              {callables.map((c) => (
                <a key={c.n} className="btn danger" href={`tel:${c.n}`}>
                  {c.n} · {c.l}
                </a>
              ))}
            </div>
            <p className="tiny muted">{callables.map((c) => `${c.n} — ${c.d}`).join(' · ')}</p>
          </div>

          {message && (
            <div className="card">
              <h3>Готовое сообщение</h3>
              <p className="muted" style={{ marginTop: 0 }}>
                {message}
              </p>
              <div className="row">
                <button
                  className="btn ghost"
                  onClick={async () => {
                    const ok = await copyText(message);
                    setNotice(ok ? 'Текст в буфере обмена' : 'Браузер не дал буфер, скопируйте вручную');
                  }}
                >
                  Копировать
                </button>
                <a
                  className="btn"
                  href={`sms:${store.contacts.map((c) => c.phone.replace(/[^\d+]/g, '')).join(',')}?body=${encodeURIComponent(message)}`}
                >
                  Отправить кругу
                </a>
              </div>
            </div>
          )}

          <div className="card">
            <h3>Журнал тревог</h3>
            {store.alerts.length === 0 ? (
              <p className="tiny muted" style={{ margin: 0 }}>
                Пока пусто. Каждая сработка остаётся в памяти устройства: дата, тихий режим, координаты, кому ушло сообщение.
              </p>
            ) : (
              <ul className="clean">
                {store.alerts.map((a) => (
                  <li key={a.id}>
                    <b>{fmtDate(a.at)}</b> · {a.silent ? 'тихий режим' : 'голосовой режим'} ·{' '}
                    {a.coords ? `${a.coords.lat.toFixed(4)}, ${a.coords.lng.toFixed(4)}` : 'без координат'}
                    <div className="tiny muted">Кому: {a.contacts.join(', ') || 'круг не задан'}</div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <p className="note" style={{ marginTop: 16 }}>
        В боевом варианте тревога уходит ещё и в Telegram-бота университета и в дежурную службу кампуса: сообщение дублируется, потому что
        один канал может не сработать в тот момент, когда он нужен. Прототип делает то же самое локально, без сервера, чтобы его можно
        было показать офлайн.
      </p>
    </>
  );
}
