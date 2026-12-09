import { Stack } from 'expo-router';

import { stackOptions } from '@/constants/navigation';

// Unterseiten, die direkt angesprungen werden, liegen immer über der Startseite des Tabs.
export const unstable_settings = { initialRouteName: 'account' };

export default function Layout() {
  return (
    <Stack screenOptions={stackOptions}>
      <Stack.Screen name="account" options={{ title: 'Account', headerShown: false }} />
      <Stack.Screen name="profile" options={{ title: 'Profil' }} />
      <Stack.Screen name="settings" options={{ title: 'Einstellungen' }} />
      <Stack.Screen name="reminders" options={{ title: 'Erinnerungen' }} />
    </Stack>
  );
}
