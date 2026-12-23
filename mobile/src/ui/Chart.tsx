import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Line, Path } from 'react-native-svg';
import { format, type Point } from '@garmin/shared/format';
import { colors } from './theme';

const H = 120;

export function Chart({ field, points }: { field: string; points: Point[] }) {
  const [width, setWidth] = useState(0);
  if (points.length < 2) return null;
  const step = Math.ceil(points.length / 300);
  const data = points.filter((_, i) => i % step === 0);
  const ys = data.map((p) => p.y);
  const min = Math.min(...ys);
  const max = Math.max(...ys);
  const span = max - min || 1;
  const path = data
    .map((p, i) => `${i ? 'L' : 'M'}${((i / (data.length - 1)) * width).toFixed(1)},${(H - 6 - ((p.y - min) / span) * (H - 12)).toFixed(1)}`)
    .join(' ');

  return (
    <View style={s.wrap}>
      <Text style={s.legend}>
        min {format(field, min)} · max {format(field, max)} · dernier {format(field, data[data.length - 1]!.y)}
      </Text>
      <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        <Svg width={width} height={H}>
          {[6, H / 2, H - 6].map((y) => (
            <Line key={y} x1={0} x2={width} y1={y} y2={y} stroke={colors.line} strokeWidth={1} />
          ))}
          {width > 0 && <Path d={path} stroke={colors.accent} strokeWidth={2} fill="none" />}
        </Svg>
      </View>
      <View style={s.axis}>
        <Text style={s.legend}>{data[0]!.x}</Text>
        <Text style={s.legend}>{data[data.length - 1]!.x}</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { gap: 4 },
  legend: { color: colors.muted, fontSize: 12 },
  axis: { flexDirection: 'row', justifyContent: 'space-between' },
});
