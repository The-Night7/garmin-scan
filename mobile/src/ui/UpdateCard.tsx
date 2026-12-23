import { useEffect, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { currentVersion, loadToken, saveToken, selfUpdate } from '../lib/update';
import { Button, Heading, s } from './kit';
import { colors } from './theme';
import { useUpdater } from './Updater';

export function UpdateCard() {
  const { check } = useUpdater();
  const [message, setMessage] = useState('');
  const [token, setToken] = useState('');
  const [saved, setSaved] = useState(false);
  useEffect(() => { loadToken().then((t) => setSaved(!!t)); }, []);

  if (!selfUpdate) return null;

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
          : 'Jeton GitHub : inutile tant que le dépôt est public.'}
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
