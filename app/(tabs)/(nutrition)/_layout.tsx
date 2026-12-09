import { Stack } from 'expo-router';

import { stackOptions } from '@/constants/navigation';

// Unterseiten, die direkt angesprungen werden, liegen immer über der Startseite des Tabs.
export const unstable_settings = { initialRouteName: 'nutrition' };

export default function Layout() {
  return (
    <Stack screenOptions={stackOptions}>
      <Stack.Screen name="nutrition" options={{ title: 'Ernährung', headerShown: false }} />
      <Stack.Screen name="recipes" options={{ title: 'Rezepte' }} />
    </Stack>
  );
}
