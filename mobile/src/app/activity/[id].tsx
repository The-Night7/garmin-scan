import { activityStats, prettyDate } from '@garmin/shared/activities';
import { find } from '@garmin/shared/insights';
import { trackBlocks } from '@garmin/shared/track';
import { useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { Text, View } from 'react-native';
import { useGarmin, useTrack } from '../../lib/garmin';
import { Blocks, Stats } from '../../ui/Blocks';
import { Card, Heading, Screen, s } from '../../ui/kit';
import { ActivityMap } from '../../ui/Map';

export default function ActivityDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const safe = encodeURIComponent(id);
  const summary = useGarmin(`/activity-service/activity/${safe}`);
  const { track, error } = useTrack(id);
  const charts = useMemo(() => (track ? trackBlocks(track) : []), [track]);

  return (
    <Screen>
      <View style={s.card}>
        <View style={s.row}>
          <Heading icon="🏅" title={String(find(summary.data, 'activityName') ?? 'Activité')}
            help={prettyDate(String(find(summary.data, 'startTimeLocal') ?? ''))} />
        </View>
        {summary.error && <Text style={s.error}>{summary.error}</Text>}
        <Stats items={activityStats(summary.data)} />
      </View>
      <View style={s.card}>
        <View style={s.row}><Heading icon="🗺️" title="Parcours" help="Vert : départ. Noir : arrivée." /></View>
        {!track && !error && <Text style={s.status}>Téléchargement du tracé…</Text>}
        {error && <Text style={s.error}>{error}</Text>}
        {track && (track.path.length ? <ActivityMap track={track.path} /> : <Text style={s.status}>Pas de GPS pour cette activité.</Text>)}
      </View>
      {charts.length > 0 && <View style={s.card}><Blocks blocks={charts} /></View>}
      <Card icon="📦" title="Toutes les données" help="Ce que Garmin renvoie pour cette activité." kind="other"
        path={`/activity-service/activity/${safe}`} />
    </Screen>
  );
}
