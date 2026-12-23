import { today } from '@garmin/shared/dates';
import { DEMO_KEY } from '@garmin/shared/demo';
import * as E from '@garmin/shared/endpoints';
import { StrictMode, useEffect, useState, type FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { clearCache, deleteKey, fetchToken, forgetToken, loadKey, saveKey } from './garmin';
import { BodyMap, Brief } from './BodyMap';
import { Card, DayPicker, RangePicker } from './kit';
import { Activities, ActivityDetail, Settings } from './pages';
import './style.css';

const TABS = [
  ['today', '🏠', "Aujourd'hui"], ['activities', '🗺️', 'Activités'], ['trends', '📈', 'Tendances'],
  ['sleep', '🌙', 'Sommeil'], ['heart', '❤️', 'Cœur'], ['body', '⚖️', 'Corps'], ['settings', '⚙️', 'Réglages'],
] as const;

const RANGED = { trends: E.trendEndpoints, sleep: E.sleepEndpoints, heart: E.heartEndpoints, body: E.bodyEndpoints };

function Setup({ onDone }: { onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const connect = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // Lu dans le formulaire : le gestionnaire de mots de passe peut l'avoir rempli.
    const value = String(new FormData(event.currentTarget).get('password') ?? '').trim();
    if (!value) return;
    setBusy(true);
    setError('');
    try {
      await fetchToken(value); // vérifie la clé avant de l'enregistrer
      saveKey(value);
      onDone();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="setup">
      <form className="card" onSubmit={connect}>
        <h1>Garmin Scan</h1>
        <p className="muted">Colle ta clé « Personal API » Garmin. Elle est gardée dans ce navigateur et sert uniquement à interroger Garmin.</p>
        <input className="hidden" name="username" defaultValue="Garmin" autoComplete="username" readOnly tabIndex={-1} aria-hidden="true" />
        <input type="password" name="password" placeholder="Ta clé API" autoComplete="current-password" required />
        {error && <p className="warn">{error}</p>}
        <button className="active" disabled={busy}>{busy ? 'Vérification…' : 'Se connecter'}</button>
        <button type="button" onClick={() => { saveKey(DEMO_KEY); onDone(); }}>Essayer en démo</button>
        <a href="https://connect.garmin.com/app/settings/personalApiToken" target="_blank" rel="noreferrer">
          Créer ma clé sur Garmin Connect
        </a>
      </form>
    </main>
  );
}

const readRoute = () => location.hash.replace(/^#\//, '') || 'today';

function App() {
  const [hasKey, setHasKey] = useState<boolean | null>(null);
  const [route, setRoute] = useState(readRoute);
  const [day, setDay] = useState(today);
  const [days, setDays] = useState(7);

  useEffect(() => {
    loadKey().then((k) => setHasKey(!!k));
    const onHash = () => setRoute(readRoute());
    addEventListener('hashchange', onHash);
    return () => removeEventListener('hashchange', onHash);
  }, []);

  const signOut = () => {
    deleteKey();
    clearCache();
    forgetToken();
    setHasKey(false);
  };

  if (hasKey === null) return null;
  if (!hasKey) return <Setup onDone={() => setHasKey(true)} />;

  const [tab, id] = route.split('/');
  const ranged = Object.hasOwn(RANGED, tab!) ? RANGED[tab as keyof typeof RANGED] : null;
  const current = tab === 'activity' ? 'activities' : tab;

  return (
    <>
      <nav>
        <h1>Garmin Scan</h1>
        {TABS.map(([name, icon, title]) => (
          <a key={name} href={`#/${name}`} className={current === name ? 'active' : ''}>{icon} {title}</a>
        ))}
      </nav>
      <main>
        <h1 className="page">{TABS.find(([name]) => name === current)?.[2]}</h1>
        {(tab === 'today' || ranged !== null) && <DayPicker day={day} onChange={setDay} />}
        {ranged !== null && <RangePicker days={days} onChange={setDays} />}
        <div className="grid" key={tab}>
          {tab === 'today' && <Brief day={day} />}
          {tab === 'body' && <BodyMap day={day} days={days} />}
          {tab === 'today' && E.dayEndpoints(day).map((e) => <Card key={e.title} {...e} />)}
          {tab !== 'body' && ranged?.(day, days).map((e) => <Card key={e.title} {...e} />)}
          {tab === 'activities' && <Activities />}
          {tab === 'activity' && /^\d+$/.test(id ?? '') && <ActivityDetail id={id!} />}
          {tab === 'settings' && <Settings onSignOut={signOut} />}
        </div>
      </main>
    </>
  );
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
