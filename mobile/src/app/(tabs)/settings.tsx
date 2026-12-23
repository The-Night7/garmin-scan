import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { ACTIVITY_TYPES, PROFILE } from '@garmin/shared/endpoints';
import { useSession } from '../../lib/session';
import { cacheCount, clearCache } from '../../lib/storage';
import { syncOffline } from '../../lib/garmin';
import { Button, Card, Screen, s } from '../../ui/kit';
import { UpdateCard } from '../../ui/UpdateCard';
import { PrivacyLink } from '../../ui/PrivacyLink';

export default function Settings() {
  const { signOut } = useSession();
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [count, setCount] = useState(0);
  useEffect(() => { cacheCount().then(setCount); }, [message]);

  const sync = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const { done, failed } = await syncOffline((d, t) => setMessage(`Téléchargement ${d}/${t}…`));
      setMessage(`Terminé : ${done - failed} réponses enregistrées, ${failed} indisponibles.`);
    } catch (e) {
      setMessage(`Arrêté : ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <UpdateCard />
      <View style={s.card}>
        <Text style={s.title}>Hors ligne</Text>
        <Text style={s.status}>{count} réponses en cache sur cet appareil.</Text>
        <Button title={busy ? 'En cours…' : 'Télécharger pour le hors ligne'} onPress={sync} />
        {!!message && <Text style={s.status}>{message}</Text>}
        <Button subtle title="Vider le cache" onPress={async () => {
          if (busy) return;
          await clearCache();
          setMessage('Cache vidé.');
        }} />
        <Button subtle title="Oublier ma clé et mes données" onPress={() => { if (!busy) signOut(); }} />
      </View>
      <Card {...PROFILE} />
      <Card {...ACTIVITY_TYPES} />
      <PrivacyLink />
    </Screen>
  );
}
