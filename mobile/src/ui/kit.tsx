import { useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { addDays, prettyDay, today } from '@garmin/shared/dates';
import type { Endpoint } from '@garmin/shared/endpoints';
import { useGarmin } from '../lib/garmin';
import { blocks, hasContent } from '@garmin/shared/insights';
import { Blocks } from './Blocks';
import { DataView } from './DataView';
import { colors } from './theme';

export function Screen({ children }: { children: ReactNode }) {
  return (
    <ScrollView style={s.screen} contentContainerStyle={s.content}>
      {children}
    </ScrollView>
  );
}

export function Button({ title, onPress, subtle }: { title: string; onPress: () => void; subtle?: boolean }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={[s.button, subtle && s.subtle]}>
      <Text style={[s.buttonText, subtle && { color: colors.text }]}>{title}</Text>
    </Pressable>
  );
}

export function Heading({ icon, title, help }: { icon: string; title: string; help?: string }) {
  return (
    <View style={[s.row, { flex: 1 }]}>
      <Text style={s.badge}>{icon}</Text>
      <View style={{ flex: 1 }}>
        <Text style={s.heading}>{title}</Text>
        {!!help && <Text style={s.status}>{help}</Text>}
      </View>
    </View>
  );
}

export function Card({ title, help, icon, kind, path }: Endpoint) {
  const { data, savedAt, live, loading, error, reload } = useGarmin(path);
  const [open, setOpen] = useState(false);
  const stamp = savedAt ? new Date(savedAt).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : '';
  const list = data === null || data === undefined ? [] : blocks(kind, data);
  const empty = data !== undefined && !list.length && !hasContent(data);

  return (
    <View style={s.card}>
      <View style={s.row}>
        <Heading icon={icon} title={title} help={help} />
        {loading && <ActivityIndicator color={colors.accent} />}
        <Pressable accessibilityLabel="Actualiser" onPress={reload} style={s.icon}>
          <Text style={s.link}>↻</Text>
        </Pressable>
      </View>
      {error && <Text style={s.error}>{error}</Text>}
      {empty && <Text style={s.status}>Rien d'enregistré pour cette période.</Text>}
      <Blocks blocks={list} />
      {!empty && data !== undefined && kind !== 'profile' && (
        <>
          <Pressable onPress={() => setOpen(!open)}>
            <Text style={s.link}>{open ? 'Masquer les détails' : list.length ? 'Tous les détails' : 'Voir les données reçues'}</Text>
          </Pressable>
          {open && <DataView value={data} />}
        </>
      )}
      {savedAt !== undefined && (
        <Text style={[s.status, { color: live ? colors.ok : colors.warn }]}>{live ? '● En direct' : '● En cache'} · {stamp}</Text>
      )}
    </View>
  );
}

export function DayPicker({ day, onChange }: { day: string; onChange: (d: string) => void }) {
  const atToday = day >= today();
  return (
    <View style={s.row}>
      <Button subtle title="‹" onPress={() => onChange(addDays(day, -1))} />
      <Text style={[s.title, { textAlign: 'center' }]}>{prettyDay(day)}</Text>
      <View style={{ opacity: atToday ? 0.3 : 1 }}>
        <Button subtle title="›" onPress={() => !atToday && onChange(addDays(day, 1))} />
      </View>
    </View>
  );
}

export function RangePicker({ days, onChange }: { days: number; onChange: (n: number) => void }) {
  return (
    <View style={s.row}>
      {[7, 14, 28].map((n) => (
        <Button key={n} subtle={n !== days} title={`${n} jours`} onPress={() => onChange(n)} />
      ))}
    </View>
  );
}

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 14, gap: 12, width: '100%', maxWidth: 860, alignSelf: 'center' },
  card: { backgroundColor: colors.card, borderRadius: 16, padding: 14, gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { color: colors.text, fontSize: 17, fontWeight: '700', flex: 1 },
  status: { color: colors.muted, fontSize: 12 },
  error: { color: colors.warn, fontSize: 13 },
  link: { color: colors.accent, fontSize: 14 },
  icon: { paddingHorizontal: 8, paddingVertical: 2 },
  heading: { color: colors.text, fontSize: 17, fontWeight: '800' },
  badge: { fontSize: 20, width: 40, height: 40, lineHeight: 40, textAlign: 'center', backgroundColor: colors.tile, borderRadius: 12, overflow: 'hidden' },
  button: { backgroundColor: colors.accent, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 16, alignItems: 'center' },
  subtle: { backgroundColor: colors.tile },
  buttonText: { color: '#04121c', fontWeight: '700' },
});
