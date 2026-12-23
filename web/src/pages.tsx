import { activitiesPath, ACTIVITY_TYPES, PROFILE } from '@garmin/shared/endpoints';
import { format, isObj, label, type Obj } from '@garmin/shared/format';
import { useState } from 'react';
import { cacheCount, clearCache, syncOffline, useGarmin } from './garmin';
import { Card } from './kit';

const PAGE = 20;
const STATS = ['distance', 'duration', 'averageHR', 'calories', 'elevationGain', 'averageSpeed'];

function Page({ start, onMore }: { start: number; onMore?: () => void }) {
  const { data, live, loading, error, reload } = useGarmin(activitiesPath(start, PAGE));
  const items = Array.isArray(data) ? (data as unknown[]).filter(isObj) : [];
  return (
    <>
      {loading && <p className="muted">Chargement…</p>}
      {error && <p className="warn">{error}{data !== undefined ? ' Affichage du cache.' : ''}</p>}
      {!loading && !live && <button onClick={reload}>Réessayer</button>}
      {!loading && data !== undefined && !items.length && <p className="muted">Aucune activité.</p>}
      {items.map((a: Obj) => (
        <a key={String(a.activityId)} className="card" href={`#/activity/${a.activityId}`}>
          <h2>{String(a.activityName ?? 'Activité')}</h2>
          <p className="muted">
            {String(a.startTimeLocal ?? '')}
            {isObj(a.activityType) ? ` · ${label(String(a.activityType.typeKey ?? ''))}` : ''}
          </p>
          <dl className="tiles">
            {STATS.filter((k) => typeof a[k] === 'number').map((k) => (
              <div key={k}>
                <dt>{label(k)}</dt>
                <dd>{format(k, a[k])}</dd>
              </div>
            ))}
          </dl>
        </a>
      ))}
      {onMore && items.length === PAGE && <button onClick={onMore}>Charger plus</button>}
    </>
  );
}

export function Activities() {
  const [pages, setPages] = useState(1);
  return (
    <>
      {Array.from({ length: pages }, (_, i) => (
        <Page key={i} start={i * PAGE} onMore={i === pages - 1 ? () => setPages(pages + 1) : undefined} />
      ))}
    </>
  );
}

export function ActivityDetail({ id }: { id: string }) {
  return (
    <>
      <a href="#/activities">‹ Retour aux activités</a>
      <Card title="Détails" path={`/activity-service/activity/${id}`} />
      <Card title="Entraînements liés" path={`/activity-service/activity/${id}/workouts`} />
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
