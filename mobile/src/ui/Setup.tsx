import Constants from 'expo-constants';
import { useState } from 'react';
import { Linking, Text, TextInput, View } from 'react-native';
import { DEMO_KEY } from '@garmin/shared/demo';
import { fetchToken } from '../lib/garmin';
import { saveKey } from '../lib/storage';
import { Button, Screen, s } from './kit';
import { PrivacyLink } from './PrivacyLink';
import { colors } from './theme';

const KEY_PAGE = 'https://connect.garmin.com/app/settings/personalApiToken';

export function Setup({ onDone }: { onDone: () => void }) {
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const connect = async () => {
    const value = key.trim();
    if (!value || busy) return;
    setBusy(true);
    setError('');
    try {
      await fetchToken(value); // vérifie la clé avant de l'enregistrer
      await saveKey(value);
      onDone();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <View style={[s.card, { marginTop: 48 }]}>
        <Text style={s.title}>{Constants.expoConfig?.name}</Text>
        <Text style={s.status}>
          Colle ta clé « Personal API » Garmin. Elle reste sur cet appareil et n'est envoyée qu'à Garmin.
        </Text>
        <TextInput
          value={key}
          onChangeText={setKey}
          onSubmitEditing={connect}
          placeholder="Ta clé API"
          placeholderTextColor={colors.muted}
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          style={{ backgroundColor: colors.tile, color: colors.text, borderRadius: 10, padding: 12 }}
        />
        {!!error && <Text style={s.error}>{error}</Text>}
        <Button title={busy ? 'Vérification…' : 'Se connecter'} onPress={connect} />
        <Button subtle title="Essayer en démo" onPress={async () => { await saveKey(DEMO_KEY); onDone(); }} />
        <Text style={s.link} onPress={() => Linking.openURL(KEY_PAGE)}>
          Créer ma clé sur Garmin Connect
        </Text>
        <Text style={s.status}>Application non officielle, sans lien avec Garmin Ltd.</Text>
        <PrivacyLink />
      </View>
    </Screen>
  );
}
