import { addDays, prettyDay, today } from '@garmin/shared/dates';
import type { Endpoint } from '@garmin/shared/endpoints';
import { useState } from 'react';
import { blocks, hasContent } from '@garmin/shared/insights';
import { Blocks } from './Blocks';
import { DataView } from './DataView';
import { useGarmin } from './garmin';

export function Card({ title, help, icon, kind, path }: Endpoint) {
  const { data, savedAt, live, loading, error, reload } = useGarmin(path);
  const [open, setOpen] = useState(false);
  const stamp = savedAt ? new Date(savedAt).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : '';
  const list = data === null || data === undefined ? [] : blocks(kind, data);
  const empty = data !== undefined && !list.length && !hasContent(data);
  const wide = list.some((b) => b.type === 'chart') || kind === 'summary';

  return (
    <article className={wide ? 'card wide' : 'card'}>
      <header>
        <span className="icon">{icon}</span>
        <div>
          <h2>{title}</h2>
          <p className="muted">{help}</p>
        </div>
        <button className="link" onClick={reload} aria-label={`Actualiser ${title}`} title="Actualiser">↻</button>
      </header>
      {loading && data === undefined && <p className="muted">Chargement…</p>}
      {error && <p className="warn">{error}</p>}
      {empty && <p className="muted">Rien d'enregistré pour cette période.</p>}
      <Blocks blocks={list} />
      {!empty && data !== undefined && kind !== 'profile' && (
        <>
          <button className="link" onClick={() => setOpen(!open)}>
            {open ? 'Masquer les détails' : list.length ? 'Tous les détails' : 'Voir les données reçues'}
          </button>
          {open && <DataView value={data} />}
        </>
      )}
      {savedAt !== undefined && (
        <footer className={live ? 'live' : 'warn'}>{live ? '● En direct' : '● En cache'} · {stamp}</footer>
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
