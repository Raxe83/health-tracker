import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { KeyboardProvider } from 'react-native-keyboard-controller';

import { colors } from '@/constants/theme';
import { initDatabase } from '@/db/init';
import { ProfileProvider } from '@/features/profile/ProfileProvider';
import { ReminderSync } from '@/features/reminders/ReminderSync';

export { ErrorBoundary } from 'expo-router';

export const unstable_settings = { anchor: '(tabs)' };

const theme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: colors.bg,
    card: colors.surface,
    border: colors.border,
    text: colors.text,
    primary: colors.accent,
  },
};

export default function RootLayout() {
  return (
    // Edge-to-edge: Status- und Navigationsleiste sind transparent. Das muss der
    // KeyboardProvider wissen, sonst stimmen die Tastatur-Abstände nicht.
    <KeyboardProvider statusBarTranslucent navigationBarTranslucent>
      <SQLiteProvider databaseName="health.db" onInit={initDatabase}>
        <ProfileProvider>
          <ThemeProvider value={theme}>
            <StatusBar style="light" />
            <ReminderSync />
            <Stack>
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen name="log-entry" options={{ presentation: 'modal' }} />
              <Stack.Screen name="symptom-type" options={{ presentation: 'modal' }} />
              <Stack.Screen name="exercises" options={{ title: 'Übungsbibliothek' }} />
              <Stack.Screen name="week-plan" options={{ title: 'Woche planen' }} />
              <Stack.Screen name="schedule-day" options={{ presentation: 'modal' }} />
              <Stack.Screen name="exercise-detail" options={{ title: 'Übung' }} />
              <Stack.Screen name="exercise-form" options={{ presentation: 'modal' }} />
              <Stack.Screen name="exercise-picker" options={{ presentation: 'modal', title: 'Übung wählen' }} />
              <Stack.Screen name="plan-form" options={{ presentation: 'modal' }} />
              <Stack.Screen name="plan-item" options={{ presentation: 'modal' }} />
              <Stack.Screen name="session-exercise" options={{ presentation: 'modal' }} />
              <Stack.Screen name="body-entry" options={{ presentation: 'modal' }} />
              <Stack.Screen name="exercise-skip" options={{ presentation: 'modal' }} />
              <Stack.Screen name="plan/[id]" options={{ title: 'Plan' }} />
              <Stack.Screen name="plan-muscles" options={{ presentation: 'modal', title: 'Muskeln' }} />
              <Stack.Screen name="workout/[id]" options={{ title: 'Training' }} />
              <Stack.Screen name="workout-finish" options={{ title: 'Auswertung' }} />
              <Stack.Screen name="settings" options={{ title: 'Einstellungen' }} />
              <Stack.Screen name="profile" options={{ title: 'Profil' }} />
              <Stack.Screen name="food-picker" options={{ title: 'Lebensmittel wählen' }} />
              <Stack.Screen name="food-form" options={{ title: 'Lebensmittel' }} />
              <Stack.Screen name="meal-add" options={{ title: 'Menge erfassen' }} />
              <Stack.Screen name="recipe-form" options={{ title: 'Gericht' }} />
              <Stack.Screen name="recipe" options={{ title: 'Rezept' }} />
              <Stack.Screen name="plan-ai" options={{ title: 'AI-Trainingsplaner' }} />
              <Stack.Screen name="reminders" options={{ title: 'Erinnerungen' }} />
              <Stack.Screen name="reminder-form" options={{ title: 'Erinnerung' }} />
              <Stack.Screen name="recipes" options={{ title: 'Rezepte' }} />
              <Stack.Screen name="meal-photo" options={{ title: 'Foto-AI' }} />
              <Stack.Screen name="barcode-scan" options={{ title: 'Barcode scannen' }} />
              <Stack.Screen name="nutrition-goals" options={{ title: 'Ernährungsziele' }} />
            </Stack>
          </ThemeProvider>
        </ProfileProvider>
      </SQLiteProvider>
    </KeyboardProvider>
  );
}
