import { activityLine, bySport, prettyDate, records, toActivities, totals, type Activity } from '@garmin/shared/activities';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useActivities } from '../../lib/garmin';
import { Stats } from '../../ui/Blocks';
import { Button, Heading, Screen, s } from '../../ui/kit';
import { ActivityMap } from '../../ui/Map';

function Row({ activity, title, sub }: { activity: Activity; title: string; sub: string }) {
  return (
    <Pressable style={[s.row, { paddingVertical: 4 }]} onPress={() => router.push(`/activity/${activity.id}`)}>
      <Text style={[s.badge, { backgroundColor: `${activity.color}33` }]}>{activity.icon}</Text>
      <View style={{ flex: 1 }}>
        <Text style={[s.heading, { fontSize: 15 }]}>{title}</Text>
        <Text style={s.status}>{sub}</Text>
      </View>
    </Pressable>
  );
}

export default function Activities() {
  const { items, loading, error } = useActivities();
  const [sport, setSport] = useState('');
  const [shown, setShown] = useState(20);
  const all = useMemo(() => toActivities(items), [items]);
  const list = useMemo(() => (sport ? all.filter((a) => a.sport === sport) : all), [all, sport]);
  const markers = useMemo(
    () => list.flatMap((a) => (a.lat === undefined || a.lon === undefined ? [] : [{
      id: a.id, lat: a.lat, lon: a.lon, color: a.color, title: `${a.icon} ${a.name}`, sub: `${prettyDate(a.date)} · ${activityLine(a)}`,
    }])),
    [list],
  );

  return (
    <Screen>
      {loading && <Text style={s.status}>Chargement de tes activités…</Text>}
      {error && <Text style={s.error}>{error}</Text>}
      {!loading && !all.length && <Text style={s.status}>Aucune activité.</Text>}
      {all.length > 0 && (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            <Button subtle={!!sport} title="Tous les sports" onPress={() => setSport('')} />
            {bySport(all).map((x) => (
              <Button key={x.sport} subtle={sport !== x.sport} title={`${x.icon} ${x.sport} (${x.count})`} onPress={() => setSport(x.sport)} />
            ))}
          </ScrollView>
          <View style={s.card}><Stats items={totals(list)} /></View>
          <View style={s.card}>
            <View style={s.row}><Heading icon="🗺️" title="Où tu as été" help={`${markers.length} activités situées. Touche un point.`} /></View>
            <ActivityMap markers={markers} />
          </View>
          <View style={s.card}>
            <View style={s.row}><Heading icon="🏆" title="Tes records" /></View>
            {records(list).map((r) => (
              <Row key={r.title} activity={r.activity} title={`${r.title} : ${r.value}`} sub={`${r.activity.name} · ${prettyDate(r.activity.date)}`} />
            ))}
          </View>
          <View style={s.card}>
            <View style={s.row}><Heading icon="📊" title="Par sport" /></View>
            {bySport(list).map((x) => (
              <View key={x.sport} style={s.row}>
                <Text style={s.badge}>{x.icon}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={[s.heading, { fontSize: 15 }]}>{x.sport} · {x.count}</Text>
                  <Text style={s.status}>{x.detail}</Text>
                </View>
              </View>
            ))}
          </View>
          <View style={s.card}>
            <View style={s.row}><Heading icon="📒" title="Journal" /></View>
            {list.slice(0, shown).map((a) => (
              <Row key={a.id} activity={a} title={a.name} sub={`${prettyDate(a.date)} · ${activityLine(a)}`} />
            ))}
            {list.length > shown && <Button title="Voir plus" onPress={() => setShown(shown + 20)} />}
          </View>
        </>
      )}
    </Screen>
  );
}
