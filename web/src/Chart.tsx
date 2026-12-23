import type { Point } from '@garmin/shared/format';

const W = 600;
const H = 160;
const fr = (n: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: Math.abs(n) >= 100 ? 0 : 1 });

export function Chart({ title, unit = '', color = '#3fb6ff', points, bars }: {
  title: string; unit?: string; color?: string; points: Point[]; bars?: boolean;
}) {
  if (points.length < 2) return null;
  const step = Math.ceil(points.length / 300);
  const data = points.filter((_, i) => i % step === 0);
  const ys = data.map((p) => p.y);
  const max = Math.max(...ys);
  // Les barres partent de zéro ; les courbes se cadrent sur les valeurs.
  const min = bars ? 0 : Math.min(...ys);
  const span = max - min || 1;
  const avg = ys.reduce((a, b) => a + b, 0) / ys.length;
  const y = (v: number) => H - 4 - ((v - min) / span) * (H - 8);
  const x = (i: number) => (i / (data.length - 1)) * W;
  const line = data.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.y).toFixed(1)}`).join(' ');
  const slot = W / data.length;

  return (
    <figure className="chart">
      <figcaption>
        <b>{title}</b>
        <span>moyenne {fr(avg)} {unit}</span>
      </figcaption>
      <div className="plot">
        <div className="scale"><span>{fr(max)}</span><span>{fr(min)}</span></div>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={title}>
          {[4, H / 2, H - 4].map((v) => <line key={v} x1="0" x2={W} y1={v} y2={v} />)}
          {bars
            ? data.map((p, i) => (
                <rect key={i} x={i * slot + slot * 0.15} width={slot * 0.7} y={y(p.y)} height={H - 4 - y(p.y)} fill={color}>
                  <title>{`${p.x} : ${fr(p.y)} ${unit}`}</title>
                </rect>
              ))
            : <>
                <path d={`${line} L${W},${H} L0,${H} Z`} fill={color} opacity="0.12" />
                <path d={line} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" />
              </>}
        </svg>
      </div>
      <div className="axis">
        <span>{data[0]!.x}</span>
        <span>{data[Math.floor(data.length / 2)]!.x}</span>
        <span>{data[data.length - 1]!.x}</span>
      </div>
    </figure>
  );
}
