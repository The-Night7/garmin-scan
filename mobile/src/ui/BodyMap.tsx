import { arrow, bodySpots, HEAD, ORGANS, OUTLINE, VIEW, type Spot } from '@garmin/shared/body';
import { headline } from '@garmin/shared/insights';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, Ellipse, LinearGradient, Path, Stop } from 'react-native-svg';
import { useGarmin } from '../lib/garmin';
import { Button, Card, Heading } from './kit';
import { colors } from './theme';

const percent = (n: number, total: number) => `${(n / total) * 100}%` as const;

function Label({ spot, day, onPress, tile }: { spot: Spot; day: string; onPress: () => void; tile?: boolean }) {
  const { data, loading } = useGarmin(spot.main.path);
  const main = headline(spot.main.kind, data, day);
  const place = tile ? s.tile : {
    position: 'absolute' as const, [spot.side]: 0, width: percent(VIEW.label, VIEW.w), top: percent(spot.y - 34, VIEW.h), height: percent(68, VIEW.h),
  };
  const text = { maxFontSizeMultiplier: 1.1, numberOfLines: 1 };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${spot.label} : ${main?.value ?? 'aucune donnée'}`}
      onPress={onPress}
      style={({ pressed }) => [s.label, place, { borderColor: main ? spot.color : colors.line, opacity: pressed ? 0.6 : 1 }]}
    >
      <Text {...text} adjustsFontSizeToFit style={s.name}>{spot.icon} {spot.label}</Text>
      <Text {...text} adjustsFontSizeToFit style={[s.value, !main && { color: colors.muted }]}>{main?.value ?? (loading ? '…' : '—')}</Text>
      {!!main?.hint && <Text {...text} style={s.name}>{main.hint}</Text>}
    </Pressable>
  );
}

function Sheet({ spot, onClose }: { spot: Spot | undefined; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={!!spot} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable accessibilityLabel="Fermer" style={s.backdrop} onPress={onClose} />
      {spot && (
        <View style={s.sheet}>
          <View style={s.top}>
            <Heading icon={spot.icon} title={spot.label} />
            <Button subtle title="Fermer" onPress={onClose} />
          </View>
          <ScrollView contentContainerStyle={{ gap: 12, paddingBottom: insets.bottom + 14 }}>
            {spot.cards.map((e) => <Card key={e.path} {...e} />)}
          </ScrollView>
        </View>
      )}
    </Modal>
  );
}

export function BodyMap({ day, days }: { day: string; days: number }) {
  const [open, setOpen] = useState<string>();
  const spots = bodySpots(day, days);
  return (
    <>
      <View style={s.figure}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${VIEW.w} ${VIEW.h}`}>
          <Defs>
            <LinearGradient id="skin" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#35506b" />
              <Stop offset="1" stopColor="#1b2938" />
            </LinearGradient>
          </Defs>
          <Path d={OUTLINE} fill="url(#skin)" stroke="#5b7c9c" strokeWidth={1.5} />
          <Ellipse {...HEAD} fill="#35506b" stroke="#5b7c9c" strokeWidth={1.5} />
          {ORGANS.map((o) => <Path key={o.d} d={o.d} fill={o.color} fillOpacity={0.45} />)}
          {spots.map((spot) => {
            const { line, head } = arrow(spot);
            return [
              <Path key={spot.id} d={line} stroke={spot.color} strokeWidth={1.5} fill="none" />,
              <Path key={`${spot.id}-head`} d={head} fill={spot.color} />,
            ];
          })}
        </Svg>
        {spots.map((spot) => <Label key={spot.id} spot={spot} day={day} onPress={() => setOpen(spot.id)} />)}
      </View>
      <Sheet spot={spots.find((x) => x.id === open)} onClose={() => setOpen(undefined)} />
    </>
  );
}

const BRIEF = ['steps', 'sleep', 'heart', 'stress', 'battery', 'water'];

/** Les chiffres clés du jour, en tuiles qui ouvrent le détail. */
export function Brief({ day }: { day: string }) {
  const [open, setOpen] = useState<string>();
  const all = bodySpots(day, 7);
  const spots = BRIEF.map((id) => all.find((x) => x.id === id)!);
  return (
    <>
      <View style={s.grid}>
        {spots.map((spot) => <Label key={spot.id} tile spot={spot} day={day} onPress={() => setOpen(spot.id)} />)}
      </View>
      <Sheet spot={spots.find((x) => x.id === open)} onClose={() => setOpen(undefined)} />
    </>
  );
}

const s = StyleSheet.create({
  figure: { width: '100%', maxWidth: 480, aspectRatio: VIEW.w / VIEW.h, alignSelf: 'center' },
  label: { backgroundColor: colors.card, borderWidth: 1.5, borderRadius: 12, paddingHorizontal: 5, justifyContent: 'center' },
  tile: { flexGrow: 1, flexBasis: '30%', minHeight: 76, paddingHorizontal: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  name: { color: colors.muted, fontSize: 10.5 },
  value: { color: colors.text, fontSize: 18, fontWeight: '800' },
  backdrop: { flex: 1, backgroundColor: '#000a' },
  sheet: { maxHeight: '85%', backgroundColor: colors.bg, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 14, gap: 12 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
