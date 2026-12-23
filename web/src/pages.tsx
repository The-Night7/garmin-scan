import { activityLine, activityStats, bySport, prettyDate, records, toActivities, totals } from '@garmin/shared/activities';
import { ACTIVITY_TYPES, PROFILE } from '@garmin/shared/endpoints';
import { find } from '@garmin/shared/insights';
import { trackBlocks } from '@garmin/shared/track';
import { useMemo, useState } from 'react';
import { Blocks, Stats } from './Blocks';
import { cacheCount, clearCache, syncOffline, useActivities, useGarmin, useTrack } from './garmin';
import { Card } from './kit';
import { MapFrame } from './MapFrame';

export function Activities() {
  const { items, loading, error } = useActivities();
  const [sport, setSport] = useState('');
  const [shown, setShown] = useState(30);
  const all = useMemo(() => toActivities(items), [items]);
  const list = useMemo(() => (sport ? all.filter((a) => a.sport === sport) : all), [all, sport]);
  const markers = useMemo(
    () => list.flatMap((a) => (a.lat === undefined || a.lon === undefined ? [] : [{
      id: a.id, lat: a.lat, lon: a.lon, color: a.color, title: `${a.icon} ${a.name}`, sub: `${prettyDate(a.date)} · ${activityLine(a)}`,
    }])),
    [list],
  );

  return (
    <>
      {loading && <p className="muted wide">Chargement de tes activités…</p>}
      {error && <p className="warn wide">{error}</p>}
      {!loading && !all.length && <p className="muted wide">Aucune activité.</p>}
      {all.length > 0 && (
        <>
          <div className="picker wide">
            <button className={sport ? '' : 'active'} onClick={() => setSport('')}>Tous les sports</button>
            {bySport(all).map((s) => (
              <button key={s.sport} className={sport === s.sport ? 'active' : ''} onClick={() => setSport(s.sport)}>
                {s.icon} {s.sport} ({s.count})
              </button>
            ))}
          </div>
          <article className="card wide"><Stats items={totals(list)} /></article>
          <article className="card wide">
            <header><span className="icon">🗺️</span><div><h2>Où tu as été</h2>
              <p className="muted">{markers.length} activités situées. Clique sur un point pour le détail.</p></div></header>
            <MapFrame markers={markers} />
          </article>
          <article className="card">
            <header><span className="icon">🏆</span><div><h2>Tes records</h2></div></header>
            {records(list).map((r) => (
              <a key={r.title} className="row" href={`#/activity/${r.activity.id}`}>
                <span className="icon">{r.activity.icon}</span>
                <div><b>{r.title} : {r.value}</b><p className="muted">{r.activity.name} · {prettyDate(r.activity.date)}</p></div>
              </a>
            ))}
          </article>
          <article className="card">
            <header><span className="icon">📊</span><div><h2>Par sport</h2></div></header>
            {bySport(list).map((s) => (
              <div key={s.sport} className="row">
                <span className="icon">{s.icon}</span>
                <div><b>{s.sport} · {s.count}</b><p className="muted">{s.detail}</p></div>
              </div>
            ))}
          </article>
          <article className="card wide">
            <header><span className="icon">📒</span><div><h2>Journal</h2></div></header>
            {list.slice(0, shown).map((a) => (
              <a key={a.id} className="row" href={`#/activity/${a.id}`}>
                <span className="icon" style={{ background: `${a.color}33` }}>{a.icon}</span>
                <div><b>{a.name}</b><p className="muted">{prettyDate(a.date)} · {activityLine(a)}</p></div>
              </a>
            ))}
            {list.length > shown && <button onClick={() => setShown(shown + 30)}>Voir plus</button>}
          </article>
        </>
      )}
    </>
  );
}

export function ActivityDetail({ id }: { id: string }) {
  const summary = useGarmin(`/activity-service/activity/${id}`);
  const { track, error } = useTrack(id);
  const stats = activityStats(summary.data);
  return (
    <>
      <a className="wide" href="#/activities">‹ Retour aux activités</a>
      <article className="card wide">
        <header><span className="icon">🏅</span><div><h2>{String(find(summary.data, 'activityName') ?? 'Activité')}</h2>
          <p className="muted">{prettyDate(String(find(summary.data, 'startTimeLocal') ?? ''))}</p></div></header>
        {summary.error && <p className="warn">{summary.error}</p>}
        <Stats items={stats} />
      </article>
      <article className="card wide">
        <header><span className="icon">🗺️</span><div><h2>Parcours</h2><p className="muted">Vert : départ. Noir : arrivée.</p></div></header>
        {!track && !error && <p className="muted">Téléchargement du tracé…</p>}
        {error && <p className="warn">{error}</p>}
        {track && (track.path.length ? <MapFrame track={track.path} /> : <p className="muted">Pas de GPS pour cette activité.</p>)}
      </article>
      {track && trackBlocks(track).length > 0 && (
        <article className="card wide"><Blocks blocks={trackBlocks(track)} /></article>
      )}
      <Card icon="📦" title="Toutes les données" help="Ce que Garmin renvoie pour cette activité." kind="other"
        path={`/activity-service/activity/${id}`} />
    </>
  );
}

export function Settings({ onSignOut }: { onSignOut: () => void }) {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const sync = async () => {
    setBusy(true);
    try {
      const { done, failed } = await syncOffline((d, t) => setMessage(`Téléchargement ${d}/${t}…`));
      setMessage(`Terminé : ${done - failed} réponses enregistrées, ${failed} indisponibles.`);
    } catch (e) {
      setMessage(`Arrêté : ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <article className="card">
        <h2>Hors ligne</h2>
        <p className="muted">{cacheCount()} réponses en cache dans ce navigateur.</p>
        <button className="active" disabled={busy} onClick={sync}>
          {busy ? 'En cours…' : 'Télécharger pour le hors ligne'}
        </button>
        {message && <p className="muted">{message}</p>}
        <button disabled={busy} onClick={() => { clearCache(); setMessage('Cache vidé.'); }}>Vider le cache</button>
        <button disabled={busy} onClick={onSignOut}>Oublier ma clé et mes données</button>
      </article>
      <Card {...PROFILE} />
      <Card {...ACTIVITY_TYPES} />
    </>
  );
}
