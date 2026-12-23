import { useLocalSearchParams } from 'expo-router';
import { Card, Screen } from '../../ui/kit';

export default function ActivityDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const safe = encodeURIComponent(id);
  return (
    <Screen>
      <Card title="Détails" path={`/activity-service/activity/${safe}`} />
      <Card title="Entraînements liés" path={`/activity-service/activity/${safe}/workouts`} />
    </Screen>
  );
}
