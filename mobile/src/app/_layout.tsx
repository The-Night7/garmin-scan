import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Session } from '../lib/session';
import { forgetToken } from '../lib/garmin';
import { clearCache, deleteKey, loadKey } from '../lib/storage';
import { Setup } from '../ui/Setup';
import { Updater } from '../ui/Updater';
import { saveToken } from '../lib/update';
import { colors } from '../ui/theme';

// L'écran de mise à jour doit aussi apparaître avant la saisie de la clé.
export default function Layout() {
  return (
    <Updater>
      <App />
    </Updater>
  );
}

function App() {
  const [hasKey, setHasKey] = useState<boolean | null>(null);
  useEffect(() => { loadKey().then((k) => setHasKey(!!k)); }, []);

  const signOut = async () => {
    await deleteKey();
    await clearCache();
    await saveToken('');
    forgetToken();
    setHasKey(false);
  };

  if (hasKey === null) return null;
  if (!hasKey) return <Setup onDone={() => setHasKey(true)} />;
  return (
    <Session.Provider value={{ signOut }}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.card },
          headerTintColor: colors.text,
          contentStyle: { backgroundColor: colors.bg },
        }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="activity/[id]" options={{ title: 'Activité' }} />
      </Stack>
    </Session.Provider>
  );
}
