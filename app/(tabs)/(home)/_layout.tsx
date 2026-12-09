import { Stack } from 'expo-router';

import { stackOptions } from '@/constants/navigation';

// Unterseiten, die direkt angesprungen werden, liegen immer über der Startseite des Tabs.
export const unstable_settings = { initialRouteName: 'index' };

export default function Layout() {
  return (
    <Stack screenOptions={stackOptions}>
      <Stack.Screen name="index" options={{ title: 'Heute', headerShown: false }} />
    </Stack>
  );
}
