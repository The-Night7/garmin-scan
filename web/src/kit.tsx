import { addDays, prettyDay, today } from '@garmin/shared/dates';
import type { Endpoint } from '@garmin/shared/endpoints';
import { useState } from 'react';
import { DataView } from './DataView';
import { useGarmin } from './garmin';

export function Card({ title, path }: Endpoint) {
  const { data, savedAt, live, loading, error, reload } = useGarmin(path);
  const [raw, setRaw] = useState(false);
  const stamp = savedAt ? new Date(savedAt).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : '';

  return (
    <article className="card">
      <header>
        <h2>{title}</h2>
        {loading && <span className="muted">Chargement…</span>}
        <button className="link" onClick={reload} aria-label={`Actualiser ${title}`}>↻</button>
      </header>
      {savedAt !== undefined && (
        <p className={live ? 'live' : 'warn'}>{live ? '● En direct' : '● En cache'} · {stamp}</p>
      )}
      {error && <p className="warn">{error}</p>}
      {data === null && <p className="muted">Aucune donnée.</p>}
      {data !== undefined && data !== null && (
        <>
          <DataView value={data} />
          <button className="link" onClick={() => setRaw(!raw)}>{raw ? 'Masquer le JSON' : 'Voir le JSON brut'}</button>
          {raw && <pre>{JSON.stringify(data, null, 2).slice(0, 20000)}</pre>}
        </>
      )}
    </article>
  );
}

export function DayPicker({ day, onChange }: { day: string; onChange: (d: string) => void }) {
  return (
    <div className="picker">
      <button onClick={() => onChange(addDays(day, -1))} aria-label="Jour précédent">‹</button>
      <input type="date" value={day} max={today()} onChange={(e) => e.target.value && onChange(e.target.value)} />
      <button disabled={day >= today()} onClick={() => onChange(addDays(day, 1))} aria-label="Jour suivant">›</button>
      <span className="muted">{prettyDay(day)}</span>
    </div>
  );
}

export function RangePicker({ days, onChange }: { days: number; onChange: (n: number) => void }) {
  return (
    <div className="picker">
      {[7, 14, 28].map((n) => (
        <button key={n} className={n === days ? 'active' : ''} onClick={() => onChange(n)}>{n} jours</button>
      ))}
    </div>
  );
}
