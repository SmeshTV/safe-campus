import { useEffect, useState } from 'react';
import Home from './views/Home';
import Checker from './views/Checker';
import Sos from './views/Sos';
import IncidentMap from './views/IncidentMap';
import Legal from './views/Legal';
import Admin from './views/Admin';

const ROUTES = [
  { hash: '#/', label: 'Обзор' },
  { hash: '#/check', label: 'Чекер' },
  { hash: '#/sos', label: 'SOS' },
  { hash: '#/map', label: 'Карта' },
  { hash: '#/legal', label: 'Куда обращаться' },
  { hash: '#/admin', label: 'Панель вуза' },
];

function currentHash(): string {
  const h = (window.location.hash || '#/').split('?')[0];
  return ROUTES.some((r) => r.hash === h) ? h : '#/';
}

export default function App() {
  const [route, setRoute] = useState<string>(currentHash());

  useEffect(() => {
    const onHash = () => {
      setRoute(currentHash());
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('hashchange', onHash);
    if (!window.location.hash) window.location.hash = '#/';
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  function go(hash: string) {
    window.location.hash = hash;
  }

  return (
    <>
      <header className="top">
        <div className="top-inner">
          <div className="brand">
            <span className="mark">Қ</span>
            <span>
              Қауіпсіз кампус
              <small>цифровая безопасность студента</small>
            </span>
          </div>
          <nav className="nav">
            {ROUTES.map((r) => (
              <button key={r.hash} onClick={() => go(r.hash)} aria-current={route === r.hash ? 'true' : 'false'}>
                {r.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="wrap">
        {route === '#/' && <Home go={go} />}
        {route === '#/check' && <Checker />}
        {route === '#/sos' && <Sos />}
        {route === '#/map' && <IncidentMap />}
        {route === '#/legal' && <Legal />}
        {route === '#/admin' && <Admin />}
      </main>

      <footer className="site">
        <div className="wrap" style={{ padding: 0 }}>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <span>
              «Қауіпсіз кампус» · заявка на ORTAQ 2026 · Арман Нурмаханбетов, КБТУ
            </span>
            <span>
              116 Антифрод-центр · 102 полиция · 112 экстренная служба · <a href="https://antifraud.kz">antifraud.kz</a>
            </span>
          </div>
          <p className="tiny">
            Демонстрационный прототип. Проверка сообщений работает по правилам, без обращения к базам банка, и не заменяет консультацию
            сотрудника банка, полиции или юриста.
          </p>
        </div>
      </footer>
    </>
  );
}
