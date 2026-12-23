import { arrow, bodySpots, HEAD, ORGANS, OUTLINE, VIEW, type Spot } from '@garmin/shared/body';
import { headline } from '@garmin/shared/insights';
import { useEffect, useRef, useState } from 'react';
import { useGarmin } from './garmin';
import { Card } from './kit';

const percent = (n: number, total: number) => `${(n / total) * 100}%`;

function Label({ spot, day, onClick, tile }: { spot: Spot; day: string; onClick: () => void; tile?: boolean }) {
  const { data, loading } = useGarmin(spot.main.path);
  const main = headline(spot.main.kind, data, day);
  const place = tile ? {} : {
    [spot.side]: 0, width: percent(VIEW.label, VIEW.w), top: percent(spot.y - 34, VIEW.h), height: percent(68, VIEW.h),
  };
  return (
    <button className="spot" onClick={onClick} style={{ ...place, borderColor: main ? spot.color : undefined }}>
      <span>{spot.icon} {spot.label}</span>
      <b>{main?.value ?? (loading ? '…' : '—')}</b>
      {main?.hint && <span>{main.hint}</span>}
    </button>
  );
}

function Sheet({ spot, onClose }: { spot: Spot; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      <div className="sheet">
        <header><h2>{spot.icon} {spot.label}</h2><button onClick={onClose}>Fermer</button></header>
        {spot.cards.map((e) => <Card key={e.path} {...e} />)}
      </div>
    </dialog>
  );
}

export function BodyMap({ day, days }: { day: string; days: number }) {
  const [open, setOpen] = useState<string>();
  const spots = bodySpots(day, days);
  const current = spots.find((s) => s.id === open);
  return (
    <div className="wide">
      <p className="muted center">Clique sur une étiquette pour voir le détail.</p>
      <div className="body-map">
        <svg viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} aria-hidden="true">
          <defs>
            <linearGradient id="skin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#35506b" /><stop offset="1" stopColor="#1b2938" /></linearGradient>
          </defs>
          <path d={OUTLINE} fill="url(#skin)" stroke="#5b7c9c" strokeWidth="1.5" />
          <ellipse {...HEAD} fill="#35506b" stroke="#5b7c9c" strokeWidth="1.5" />
          {ORGANS.map((o) => <path key={o.d} d={o.d} fill={o.color} opacity="0.45" />)}
          {spots.map((s) => {
            const { line, head } = arrow(s);
            return <g key={s.id}><path d={line} stroke={s.color} strokeWidth="1.5" fill="none" /><path d={head} fill={s.color} /></g>;
          })}
        </svg>
        {spots.map((s) => <Label key={s.id} spot={s} day={day} onClick={() => setOpen(s.id)} />)}
      </div>
      {current && <Sheet spot={current} onClose={() => setOpen(undefined)} />}
    </div>
  );
}

const BRIEF = ['steps', 'sleep', 'heart', 'stress', 'battery', 'water'];

export function Brief({ day }: { day: string }) {
  const [open, setOpen] = useState<string>();
  const all = bodySpots(day, 7);
  const spots = BRIEF.map((id) => all.find((s) => s.id === id)!);
  const current = spots.find((s) => s.id === open);
  return (
    <div className="wide brief">
      {spots.map((s) => <Label key={s.id} tile spot={s} day={day} onClick={() => setOpen(s.id)} />)}
      {current && <Sheet spot={current} onClose={() => setOpen(undefined)} />}
    </div>
  );
}
