import { format, type Point } from '@garmin/shared/format';

const W = 600;
const H = 140;

export function Chart({ field, points }: { field: string; points: Point[] }) {
  if (points.length < 2) return null;
  const step = Math.ceil(points.length / 300);
  const data = points.filter((_, i) => i % step === 0);
  const ys = data.map((p) => p.y);
  const min = Math.min(...ys);
  const max = Math.max(...ys);
  const span = max - min || 1;
  const path = data
    .map((p, i) => `${i ? 'L' : 'M'}${((i / (data.length - 1)) * W).toFixed(1)},${(H - 6 - ((p.y - min) / span) * (H - 12)).toFixed(1)}`)
    .join(' ');
  const last = data[data.length - 1]!;

  return (
    <figure className="chart">
      <figcaption>
        min {format(field, min)} · max {format(field, max)} · dernier {format(field, last.y)}
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={field}>
        {[6, H / 2, H - 6].map((y) => (
          <line key={y} x1="0" x2={W} y1={y} y2={y} />
        ))}
        <path d={path} />
      </svg>
      <div className="axis">
        <span>{data[0]!.x}</span>
        <span>{last.x}</span>
      </div>
    </figure>
  );
}
