import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Session } from '../lib/session';
import { forgetToken } from '../lib/garmin';
import { clearCache, deleteKey, loadKey } from '../lib/storage';
import { Setup } from '../ui/Setup';
import { colors } from '../ui/theme';

export default function Layout() {
  const [hasKey, setHasKey] = useState<boolean | null>(null);
  useEffect(() => { loadKey().then((k) => setHasKey(!!k)); }, []);

  const signOut = async () => {
    await deleteKey();
    await clearCache();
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
