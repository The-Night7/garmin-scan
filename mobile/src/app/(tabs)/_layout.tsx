import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { colors } from '../../ui/theme';

type Icon = ComponentProps<typeof Ionicons>['name'];
const TABS: [string, string, Icon][] = [
  ['index', 'Jour', 'today'],
  ['activities', 'Activités', 'map'],
  ['trends', 'Stats', 'trending-up'],
  ['sleep', 'Sommeil', 'moon'],
  ['heart', 'Cœur', 'heart'],
  ['body', 'Corps', 'body'],
  ['settings', 'Réglages', 'settings'],
];

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.card },
        headerTintColor: colors.text,
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.line },
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontSize: 10 },
        // Sept onglets : le texte agrandi du téléphone couperait les libellés.
        tabBarAllowFontScaling: false,
        sceneStyle: { backgroundColor: colors.bg },
      }}>
      {TABS.map(([name, title, icon]) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{ title, tabBarIcon: ({ color, size }) => <Ionicons name={icon} color={color as string} size={size} /> }}
        />
      ))}
    </Tabs>
  );
}
