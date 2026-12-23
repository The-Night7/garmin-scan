// Affiche n'importe quelle réponse Garmin : tuiles, courbes et listes, selon sa forme.
import { dailySeries, format, hidden, isObj, isScalar, label, timeSeries } from '@garmin/shared/format';
import { useState } from 'react';
import { Chart } from './Chart';

function List({ name, items, depth }: { name: string; items: unknown[]; depth: number }) {
  const [shown, setShown] = useState(3);
  return (
    <div className="block">
      {items.slice(0, shown).map((item, i) => (
        <div key={i} className="item">
          <DataView value={item} name={name} depth={depth + 1} />
        </div>
      ))}
      {items.length > shown && (
        <button className="link" onClick={() => setShown(shown + 10)}>
          Voir plus ({items.length - shown})
        </button>
      )}
    </div>
  );
}

export function DataView({ value, name = '', depth = 0 }: { value: unknown; name?: string; depth?: number }) {
  if (value === null || value === undefined || value === '') return null;
  if (isScalar(value)) return <strong>{format(name, value)}</strong>;
  if (depth > 5) return null;

  if (Array.isArray(value)) {
    if (!value.length) return <p className="muted">Aucune donnée.</p>;
    const points = timeSeries(name, value);
    if (points) return <Chart field={name} points={points} />;
    if (value.every(isScalar)) return <p className="muted">{value.slice(0, 30).join(', ')}</p>;
    if (value.length === 1) return <DataView value={value[0]} name={name} depth={depth} />;
    const series = dailySeries(value);
    return (
      <div className="block">
        {series.slice(0, 8).map((serie) => (
          <div key={serie.key}>
            <h3>{label(serie.key)}</h3>
            <Chart field={serie.key} points={serie.points} />
          </div>
        ))}
        <List name={name} items={series.length ? [...value].reverse() : value} depth={depth} />
      </div>
    );
  }

  if (!isObj(value)) return null;
  const entries = Object.entries(value).filter(([k, v]) => !hidden(k) && v !== null && v !== '');
  const scalars = entries.filter(([, v]) => isScalar(v));
  const nested = entries.filter(([, v]) => !isScalar(v) && !(Array.isArray(v) && !v.length));
  if (!entries.length) return <p className="muted">Aucune donnée.</p>;

  return (
    <div className="block">
      {scalars.length > 0 && (
        <dl className="tiles">
          {scalars.map(([k, v]) => (
            <div key={k}>
              <dt>{label(k)}</dt>
              <dd>{format(k, v)}</dd>
            </div>
          ))}
        </dl>
      )}
      {nested.map(([k, v]) => (
        <section key={k}>
          <h3>{label(k)}</h3>
          <DataView value={v} name={k} depth={depth + 1} />
        </section>
      ))}
    </div>
  );
}
