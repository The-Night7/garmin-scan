// Affiche n'importe quelle réponse Garmin : tuiles, courbes et listes, selon sa forme.
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { dailySeries, format, hidden, isObj, isScalar, label, timeSeries } from '@garmin/shared/format';
import { Chart } from './Chart';
import { colors } from './theme';

function Tiles({ entries }: { entries: [string, unknown][] }) {
  return (
    <View style={s.grid}>
      {entries.map(([k, v]) => (
        <View key={k} style={s.tile}>
          <Text style={s.tileLabel}>{label(k)}</Text>
          <Text style={s.tileValue}>{format(k, v)}</Text>
        </View>
      ))}
    </View>
  );
}

function List({ name, items, depth }: { name: string; items: unknown[]; depth: number }) {
  const [shown, setShown] = useState(3);
  return (
    <View style={s.block}>
      {items.slice(0, shown).map((item, i) => (
        <View key={i} style={s.item}>
          <DataView value={item} name={name} depth={depth + 1} />
        </View>
      ))}
      {items.length > shown && (
        <Pressable onPress={() => setShown(shown + 10)}>
          <Text style={s.link}>Voir plus ({items.length - shown})</Text>
        </Pressable>
      )}
    </View>
  );
}

export function DataView({ value, name = '', depth = 0 }: { value: unknown; name?: string; depth?: number }) {
  if (value === null || value === undefined || value === '') return null;
  if (isScalar(value)) return <Text style={s.tileValue}>{format(name, value)}</Text>;
  if (depth > 5) return null;

  if (Array.isArray(value)) {
    if (!value.length) return <Text style={s.tileLabel}>Aucune donnée.</Text>;
    const points = timeSeries(name, value);
    if (points) return <Chart field={name} points={points} />;
    if (value.every(isScalar)) return <Text style={s.tileLabel}>{value.slice(0, 30).join(', ')}</Text>;
    if (value.length === 1) return <DataView value={value[0]} name={name} depth={depth} />;
    const series = dailySeries(value);
    return (
      <View style={s.block}>
        {series.slice(0, 8).map((serie) => (
          <View key={serie.key}>
            <Text style={s.heading}>{label(serie.key)}</Text>
            <Chart field={serie.key} points={serie.points} />
          </View>
        ))}
        <List name={name} items={series.length ? [...value].reverse() : value} depth={depth} />
      </View>
    );
  }

  if (!isObj(value)) return null;
  const entries = Object.entries(value).filter(([k, v]) => !hidden(k) && v !== null && v !== '');
  const scalars = entries.filter(([, v]) => isScalar(v));
  const nested = entries.filter(([, v]) => !isScalar(v) && !(Array.isArray(v) && !v.length));
  if (!entries.length) return <Text style={s.tileLabel}>Aucune donnée.</Text>;

  return (
    <View style={s.block}>
      {scalars.length > 0 && <Tiles entries={scalars} />}
      {nested.map(([k, v]) => (
        <View key={k} style={s.section}>
          <Text style={s.heading}>{label(k)}</Text>
          <DataView value={v} name={k} depth={depth + 1} />
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  block: { gap: 10 },
  section: { gap: 6 },
  heading: { color: colors.text, fontWeight: '600', fontSize: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tile: { backgroundColor: colors.tile, borderRadius: 10, padding: 10, minWidth: 130, flexGrow: 1, flexBasis: 130 },
  tileLabel: { color: colors.muted, fontSize: 12 },
  tileValue: { color: colors.text, fontSize: 17, fontWeight: '600' },
  item: { borderLeftWidth: 2, borderLeftColor: colors.line, paddingLeft: 10 },
  link: { color: colors.accent, paddingVertical: 6 },
});
