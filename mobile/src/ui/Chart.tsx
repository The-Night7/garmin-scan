import type { Point } from '@garmin/shared/format';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Line, Path, Rect } from 'react-native-svg';
import { colors } from './theme';

const H = 140;
const fr = (n: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: Math.abs(n) >= 100 ? 0 : 1 });

export function Chart({ title, unit = '', color = colors.accent, points, bars }: {
  title: string; unit?: string; color?: string; points: Point[]; bars?: boolean;
}) {
  const [width, setWidth] = useState(0);
  if (points.length < 2) return null;
  const step = Math.ceil(points.length / 200);
  const data = points.filter((_, i) => i % step === 0);
  const ys = data.map((p) => p.y);
  const max = Math.max(...ys);
  const min = bars ? 0 : Math.min(...ys);
  const span = max - min || 1;
  const avg = ys.reduce((a, b) => a + b, 0) / ys.length;
  const y = (v: number) => H - 4 - ((v - min) / span) * (H - 8);
  const line = data.map((p, i) => `${i ? 'L' : 'M'}${((i / (data.length - 1)) * width).toFixed(1)},${y(p.y).toFixed(1)}`).join(' ');
  const slot = width / data.length;

  return (
    <View style={s.wrap}>
      <View style={s.between}>
        <Text style={s.title}>{title}</Text>
        <Text style={s.muted}>moyenne {fr(avg)} {unit}</Text>
      </View>
      <View style={s.plot}>
        <View style={s.scale}>
          <Text style={s.muted} numberOfLines={1}>{fr(max)}</Text>
          <Text style={s.muted} numberOfLines={1}>{fr(min)}</Text>
        </View>
        <View style={{ flex: 1 }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
          {width > 0 && (
            <Svg width={width} height={H}>
              {[4, H / 2, H - 4].map((v) => <Line key={v} x1={0} x2={width} y1={v} y2={v} stroke={colors.line} />)}
              {bars
                ? data.map((p, i) => (
                    <Rect key={i} x={i * slot + slot * 0.15} width={slot * 0.7} y={y(p.y)} height={H - 4 - y(p.y)} fill={color} rx={2} />
                  ))
                : <>
                    <Path d={`${line} L${width},${H} L0,${H} Z`} fill={color} fillOpacity={0.12} />
                    <Path d={line} stroke={color} strokeWidth={2} fill="none" />
                  </>}
            </Svg>
          )}
        </View>
      </View>
      <View style={[s.between, { paddingLeft: 50 }]}>
        <Text style={s.muted}>{data[0]!.x}</Text>
        <Text style={s.muted}>{data[Math.floor(data.length / 2)]!.x}</Text>
        <Text style={s.muted}>{data[data.length - 1]!.x}</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { gap: 6 },
  between: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  title: { color: colors.text, fontWeight: '700', flexShrink: 1 },
  muted: { color: colors.muted, fontSize: 11 },
  plot: { flexDirection: 'row', gap: 6 },
  scale: { width: 44, justifyContent: 'space-between', alignItems: 'flex-end' },
});
