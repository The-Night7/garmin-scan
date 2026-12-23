import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, Modal, Platform, ScrollView, Text, View } from 'react-native';
import { checkUpdate, currentVersion, downloadAndInstall, selfUpdate, type Update } from '../lib/update';
import { Button, s } from './kit';
import { colors } from './theme';

const Context = createContext<{ check: () => Promise<string> }>({ check: async () => '' });
export const useUpdater = () => useContext(Context);

const EVERY = 10 * 60_000; // GitHub limite le nombre de demandes

export function Updater({ children }: { children: ReactNode }) {
  const [update, setUpdate] = useState<Update | null>(null);
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState('');
  const last = useRef(0);
  const dismissed = useRef('');

  const look = useCallback(async (asked: boolean): Promise<string> => {
    if (!selfUpdate || Platform.OS !== 'android') return 'Les mises à jour intégrées sont réservées à Android.';
    last.current = Date.now();
    const found = await checkUpdate();
    if (!found) return `Tu as la dernière version (${currentVersion}).`;
    setUpdate(found);
    if (asked || dismissed.current !== found.version) setVisible(true);
    return `Version ${found.version} disponible.`;
  }, []);

  // Au lancement, puis à chaque retour dans l'application. Un échec reste silencieux ici.
  useEffect(() => {
    look(false).catch(() => {});
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && Date.now() - last.current > EVERY) look(false).catch(() => {});
    });
    return () => sub.remove();
  }, [look]);

  const install = async () => {
    if (!update || progress !== null) return;
    setError('');
    setProgress(0);
    try {
      await downloadAndInstall(update, setProgress);
    } catch (e) {
      setError(`Échec : ${(e as Error).message}`);
    } finally {
      setProgress(null);
    }
  };

  const later = () => {
    dismissed.current = update?.version ?? '';
    setVisible(false);
  };

  return (
    <Context.Provider value={{ check: () => look(true) }}>
      {children}
      <Modal visible={visible && !!update} animationType="slide" onRequestClose={later}>
        <View style={[s.screen, { padding: 20, paddingTop: 60, gap: 14 }]}>
          <Text style={{ fontSize: 56, textAlign: 'center' }}>🚀</Text>
          <Text style={[s.heading, { fontSize: 26, textAlign: 'center' }]}>Mise à jour disponible</Text>
          <Text style={[s.status, { textAlign: 'center', fontSize: 15 }]}>
            Version {currentVersion} → {update?.version} · {((update?.size ?? 0) / 1e6).toFixed(0)} Mo
          </Text>
          <ScrollView style={{ flex: 1 }} contentContainerStyle={s.card}>
            <Text style={s.heading}>Nouveautés</Text>
            <Text style={{ color: colors.text }}>{update?.notes.trim() || 'Pas de notes pour cette version.'}</Text>
          </ScrollView>
          {progress !== null && (
            <View style={{ gap: 6 }}>
              <View style={{ height: 10, borderRadius: 5, backgroundColor: colors.line, overflow: 'hidden' }}>
                <View style={{ height: 10, width: `${progress * 100}%`, backgroundColor: colors.accent }} />
              </View>
              <Text style={[s.status, { textAlign: 'center' }]}>Téléchargement {Math.round(progress * 100)} %</Text>
            </View>
          )}
          {!!error && <Text style={s.error}>{error}</Text>}
          <Button title={progress === null ? 'Mettre à jour' : 'En cours…'} onPress={install} />
          <Button subtle title="Plus tard" onPress={later} />
        </View>
      </Modal>
    </Context.Provider>
  );
}
