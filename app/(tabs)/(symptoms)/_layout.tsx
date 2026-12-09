import { Stack } from 'expo-router';

import { stackOptions } from '@/constants/navigation';

// Unterseiten, die direkt angesprungen werden, liegen immer über der Startseite des Tabs.
export const unstable_settings = { initialRouteName: 'log' };

export default function Layout() {
  return (
    <Stack screenOptions={stackOptions}>
      <Stack.Screen name="log" options={{ title: 'Symptome', headerShown: false }} />
    </Stack>
  );
}
