import type { Block, Stat } from '@garmin/shared/insights';
import { Chart } from './Chart';

export function Stats({ items }: { items: Stat[] }) {
  return (
    <div className="stats">
      {items.map((s) => (
        <div key={s.label} className="stat" style={{ borderTopColor: s.color }}>
          <span className="stat-label">{s.label}</span>
          <span className="stat-value">{s.value}</span>
          {s.hint && <span className="muted">{s.hint}</span>}
          {s.progress !== undefined && (
            <div className="bar"><div style={{ width: `${s.progress * 100}%`, background: s.color }} /></div>
          )}
        </div>
      ))}
    </div>
  );
}

export function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <>
      {blocks.map((b, i) => {
        if (b.type === 'stats') return <Stats key={i} items={b.items} />;
        if (b.type === 'chart') return <Chart key={b.title} {...b} />;
        if (b.type === 'rows') {
          return (
            <table key={i}><tbody>
              {b.rows.map((r) => <tr key={r.label}><th>{r.label}</th><td>{r.value}</td></tr>)}
            </tbody></table>
          );
        }
        return (
          <div key={b.title} className="block">
            <h3>{b.title}</h3>
            <div className="split">
              {b.parts.map((p) => <div key={p.label} style={{ flex: p.value, background: p.color }} title={`${p.label} ${p.text}`} />)}
            </div>
            <div className="legend">
              {b.parts.map((p) => <span key={p.label}><i style={{ background: p.color }} />{p.label} <b>{p.text}</b></span>)}
            </div>
          </div>
        );
      })}
    </>
  );
}
