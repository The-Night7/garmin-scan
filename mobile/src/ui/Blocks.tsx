import type { Block, Stat } from '@garmin/shared/insights';
import { StyleSheet, Text, View } from 'react-native';
import { Chart } from './Chart';
import { colors } from './theme';

export function Stats({ items }: { items: Stat[] }) {
  return (
    <View style={s.grid}>
      {items.map((i) => (
        <View key={i.label} style={[s.stat, { borderTopColor: i.color }]}>
          <Text style={s.muted}>{i.label}</Text>
          <Text style={s.value}>{i.value}</Text>
          {!!i.hint && <Text style={s.muted}>{i.hint}</Text>}
          {i.progress !== undefined && (
            <View style={s.bar}><View style={{ height: 6, width: `${i.progress * 100}%`, backgroundColor: i.color }} /></View>
          )}
        </View>
      ))}
    </View>
  );
}

export function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <>
      {blocks.map((b, index) => {
        if (b.type === 'stats') return <Stats key={index} items={b.items} />;
        if (b.type === 'chart') return <Chart key={b.title} {...b} />;
        if (b.type === 'rows') {
          return (
            <View key={index}>
              {b.rows.map((r) => (
                <View key={r.label} style={s.line}>
                  <Text style={s.text}>{r.label}</Text>
                  <Text style={[s.text, { fontWeight: '700' }]}>{r.value}</Text>
                </View>
              ))}
            </View>
          );
        }
        return (
          <View key={b.title} style={{ gap: 8 }}>
            <Text style={[s.text, { fontWeight: '700' }]}>{b.title}</Text>
            <View style={s.split}>
              {b.parts.map((p) => <View key={p.label} style={{ flex: p.value, backgroundColor: p.color }} />)}
            </View>
            <View style={s.legend}>
              {b.parts.map((p) => (
                <View key={p.label} style={s.key}>
                  <View style={[s.dot, { backgroundColor: p.color }]} />
                  <Text style={s.text}>{p.label} {p.text}</Text>
                </View>
              ))}
            </View>
          </View>
        );
      })}
    </>
  );
}

const s = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stat: { backgroundColor: colors.tile, borderRadius: 12, borderTopWidth: 3, borderTopColor: colors.line, padding: 12, gap: 3, flexGrow: 1, flexBasis: 135 },
  muted: { color: colors.muted, fontSize: 12 },
  value: { color: colors.text, fontSize: 24, fontWeight: '800' },
  text: { color: colors.text, fontSize: 13 },
  bar: { height: 6, borderRadius: 3, backgroundColor: colors.line, overflow: 'hidden' },
  line: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.line },
  split: { flexDirection: 'row', height: 22, borderRadius: 11, overflow: 'hidden', gap: 2 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  key: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 10, height: 10, borderRadius: 3 },
});
