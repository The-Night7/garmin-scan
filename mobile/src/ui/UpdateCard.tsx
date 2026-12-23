import { useEffect, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { currentVersion, loadToken, saveToken } from '../lib/update';
import { Button, Heading, s } from './kit';
import { colors } from './theme';
import { useUpdater } from './Updater';

export function UpdateCard() {
  const { check } = useUpdater();
  const [message, setMessage] = useState('');
  const [token, setToken] = useState('');
  const [saved, setSaved] = useState(false);
  useEffect(() => { loadToken().then((t) => setSaved(!!t)); }, []);

  const run = () => {
    setMessage('Recherche…');
    check().then(setMessage, (e) => setMessage((e as Error).message));
  };
  const store = async (value: string) => {
    await saveToken(value);
    setSaved(!!value);
    setToken('');
    if (value) run();
    else setMessage('Jeton oublié.');
  };

  return (
    <View style={s.card}>
      <View style={s.row}><Heading icon="🚀" title="Mises à jour" help={`Version installée : ${currentVersion}`} /></View>
      <Button title="Vérifier maintenant" onPress={run} />
      {!!message && <Text style={s.status}>{message}</Text>}
      <Text style={s.status}>
        {saved
          ? 'Jeton GitHub enregistré.'
          : 'Dépôt privé : colle un jeton GitHub « fine-grained » limité à garmin-scan, avec Contents en lecture seule.'}
      </Text>
      {saved ? (
        <Button subtle title="Oublier le jeton GitHub" onPress={() => store('')} />
      ) : (
        <>
          <TextInput value={token} onChangeText={setToken} placeholder="Jeton GitHub" placeholderTextColor={colors.muted}
            secureTextEntry autoCapitalize="none" autoCorrect={false}
            style={{ backgroundColor: colors.tile, color: colors.text, borderRadius: 10, padding: 12 }} />
          <Button subtle title="Enregistrer le jeton" onPress={() => { if (token.trim()) store(token.trim()); }} />
        </>
      )}
    </View>
  );
}
