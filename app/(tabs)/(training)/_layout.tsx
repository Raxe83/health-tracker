import { Stack } from 'expo-router';

import { stackOptions } from '@/constants/navigation';

// Unterseiten, die direkt angesprungen werden, liegen immer über der Startseite des Tabs.
export const unstable_settings = { initialRouteName: 'training' };

export default function Layout() {
  return (
    <Stack screenOptions={stackOptions}>
      <Stack.Screen name="training" options={{ title: 'Training', headerShown: false }} />
      <Stack.Screen name="plan/[id]" options={{ title: 'Plan' }} />
      <Stack.Screen name="exercises" options={{ title: 'Übungsbibliothek' }} />
      <Stack.Screen name="week-plan" options={{ title: 'Woche planen' }} />
    </Stack>
  );
}
