import { DarkTheme, SplashScreen, Stack, ThemeProvider } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { KeyboardProvider } from 'react-native-keyboard-controller';

import { detailSheetOptions, modalOptions, sheetOptions, stackOptions } from '@/constants/navigation';
import { modalScreenLayout } from '@/components/ui/ModalFrame';
import { colors } from '@/constants/theme';
import { initDatabase } from '@/db/init';
import { DialogHost } from '@/features/feedback/DialogHost';
import { ToastHost } from '@/features/feedback/ToastHost';
import { OnboardingProvider, useOnboarding } from '@/features/onboarding/OnboardingProvider';
import { ProfileProvider } from '@/features/profile/ProfileProvider';
import { ReminderSync } from '@/features/reminders/ReminderSync';
import { UpdateCheckOnStart } from '@/features/updates/UpdateCheckOnStart';

export { ErrorBoundary } from 'expo-router';

SplashScreen.preventAutoHideAsync();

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
          <OnboardingProvider>
            <ThemeProvider value={theme}>
              <StatusBar style="light" />
              <ReminderSync />
              <UpdateCheckOnStart />
              <RootStack />
              <ToastHost />
              <DialogHost />
            </ThemeProvider>
          </OnboardingProvider>
        </ProfileProvider>
      </SQLiteProvider>
    </KeyboardProvider>
  );
}

/**
 * Oberste Ebene: die Tabs, darüber alles, was aus mehreren Tabs heraus geöffnet wird.
 * Eingaben fahren als Karte von unten herein (ModalFrame), das laufende Training liegt im Vollbild über den Tabs.
 * Solange die Einrichtung nicht abgeschlossen ist, gibt es nur das Onboarding.
 */
function RootStack() {
  const { done } = useOnboarding();

  useEffect(() => {
    if (done !== null) SplashScreen.hideAsync();
  }, [done]);

  if (done === null) return null;

  return (
    <Stack screenLayout={modalScreenLayout} screenOptions={stackOptions}>
      <Stack.Protected guard={!done}>
        <Stack.Screen name="onboarding" options={{ headerShown: false, animation: 'fade', gestureEnabled: false }} />
      </Stack.Protected>
      <Stack.Protected guard={done}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false, animation: 'fade' }} />

        {/* Training im Vollbild ohne Tabbar */}
        <Stack.Screen name="workout/[id]" options={{ title: 'Training', animation: 'slide_from_bottom', gestureEnabled: false }} />
        <Stack.Screen name="workout-finish" options={{ title: 'Auswertung', animation: 'fade_from_bottom' }} />

        {/* Kurze Auswahl als Sheet */}
        <Stack.Screen name="schedule-day" options={sheetOptions} />
        <Stack.Screen name="getting-started" options={sheetOptions} />
        <Stack.Screen name="reminders-today" options={sheetOptions} />

        {/* Detailansichten als großes Sheet */}
        <Stack.Screen name="exercise-detail" options={detailSheetOptions} />
        <Stack.Screen name="plan-muscles" options={detailSheetOptions} />
        <Stack.Screen name="muscles-week" options={detailSheetOptions} />

        {/* Eingaben und Detailansichten, die aus mehreren Tabs kommen */}
        <Stack.Screen name="log-entry" options={modalOptions} />
        <Stack.Screen name="symptom-type" options={modalOptions} />
        <Stack.Screen name="body-entry" options={modalOptions} />
        {/* Testumgebung, nur in der Entwicklung erreichbar */}
        <Stack.Protected guard={__DEV__}>
          <Stack.Screen name="playbook" options={{ ...modalOptions, title: 'Playbook' }} />
          <Stack.Screen
            name="playbook-onboarding"
            options={{ presentation: 'fullScreenModal', headerShown: false, animation: 'fade', gestureEnabled: false }}
          />
        </Stack.Protected>
        <Stack.Screen name="exercise-form" options={modalOptions} />
        <Stack.Screen name="exercise-picker" options={{ ...modalOptions, title: 'Übung wählen' }} />
        <Stack.Screen name="exercise-skip" options={modalOptions} />
        <Stack.Screen name="workout-info" options={{ ...modalOptions, title: 'Training' }} />
        <Stack.Screen name="workout-order" options={{ ...modalOptions, title: 'Reihenfolge' }} />
        <Stack.Screen name="plan-form" options={modalOptions} />
        <Stack.Screen name="plan-ai" options={{ ...modalOptions, title: 'AI-Trainingsplaner' }} />
        <Stack.Screen name="plan-item" options={modalOptions} />
        <Stack.Screen name="session-exercise" options={modalOptions} />
        <Stack.Screen name="food-picker" options={{ ...modalOptions, title: 'Lebensmittel wählen' }} />
        <Stack.Screen name="food-form" options={{ ...modalOptions, title: 'Lebensmittel' }} />
        <Stack.Screen name="meal-add" options={{ ...modalOptions, title: 'Menge erfassen' }} />
        <Stack.Screen name="meal-photo" options={{ ...modalOptions, title: 'Foto-AI' }} />
        <Stack.Screen name="barcode-scan" options={{ presentation: 'fullScreenModal', animation: 'fade', title: 'Barcode scannen' }} />
        <Stack.Screen name="recipe" options={{ ...modalOptions, title: 'Rezept' }} />
        <Stack.Screen name="recipe-form" options={{ ...modalOptions, title: 'Gericht' }} />
        <Stack.Screen name="nutrition-goals" options={{ ...modalOptions, title: 'Ernährungsziele' }} />
        <Stack.Screen name="reminder-form" options={{ ...modalOptions, title: 'Erinnerung' }} />
      </Stack.Protected>
    </Stack>
  );
}
