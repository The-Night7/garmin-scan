import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { activitiesPath } from '@garmin/shared/endpoints';
import { format, isObj, label, type Obj } from '@garmin/shared/format';
import { useGarmin } from '../../lib/garmin';
import { Button, Screen, s } from '../../ui/kit';
import { colors } from '../../ui/theme';

const PAGE = 20;
const STATS = ['distance', 'duration', 'averageHR', 'calories', 'elevationGain', 'averageSpeed'];

function Page({ start, onMore }: { start: number; onMore?: () => void }) {
  const { data, live, loading, error, reload } = useGarmin(activitiesPath(start, PAGE));
  const items = Array.isArray(data) ? (data as unknown[]).filter(isObj) : [];
  return (
    <>
      {loading && <Text style={s.status}>Chargement…</Text>}
      {error && <Text style={s.error}>{error}{data !== undefined ? ' Affichage du cache.' : ''}</Text>}
      {!loading && !live && <Button subtle title="Réessayer" onPress={reload} />}
      {!loading && data !== undefined && !items.length && <Text style={s.status}>Aucune activité.</Text>}
      {items.map((a: Obj) => (
        <Pressable key={String(a.activityId)} style={s.card} onPress={() => router.push(`/activity/${a.activityId}`)}>
          <Text style={s.title}>{String(a.activityName ?? 'Activité')}</Text>
          <Text style={s.status}>
            {String(a.startTimeLocal ?? '')}
            {isObj(a.activityType) ? ` · ${label(String(a.activityType.typeKey ?? ''))}` : ''}
          </Text>
          <View style={[s.row, { flexWrap: 'wrap', gap: 16 }]}>
            {STATS.filter((k) => typeof a[k] === 'number').map((k) => (
              <View key={k}>
                <Text style={s.status}>{label(k)}</Text>
                <Text style={{ color: colors.text, fontWeight: '600' }}>{format(k, a[k])}</Text>
              </View>
            ))}
          </View>
        </Pressable>
      ))}
      {onMore && items.length === PAGE && <Button title="Charger plus" onPress={onMore} />}
    </>
  );
}

export default function Activities() {
  const [pages, setPages] = useState(1);
  return (
    <Screen>
      {Array.from({ length: pages }, (_, i) => (
        <Page key={i} start={i * PAGE} onMore={i === pages - 1 ? () => setPages(pages + 1) : undefined} />
      ))}
    </Screen>
  );
}
