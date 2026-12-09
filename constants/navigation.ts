import type { NativeStackNavigationOptions } from 'expo-router';

import { colors } from './theme';

/** Gemeinsames Aussehen aller Stacks: dunkle Kopfzeile ohne Schatten, Inhalt im App-Hintergrund. */
export const stackOptions: NativeStackNavigationOptions = {
  headerStyle: { backgroundColor: colors.bg },
  headerTintColor: colors.text,
  headerTitleStyle: { fontWeight: '700' },
  headerShadowVisible: false,
  contentStyle: { backgroundColor: colors.bg },
  animation: 'slide_from_right',
};

/**
 * Eingabe-Modal als Karte über der App. Der oberste Stack legt solche Seiten per screenLayout in den ModalFrame.
 * Transparent, damit die Seite darunter sichtbar und unverändert stehen bleibt: Bei 'modal' baut Android
 * sie beim Zurückgehen neu auf und ihr Header rutscht sichtbar nach. Kopfzeile, Abdunkeln und das
 * Hereinfahren übernimmt ModalFrame, der Screen selbst blendet nur ein und aus.
 */
export const modalOptions: NativeStackNavigationOptions = {
  presentation: 'transparentModal',
  animation: 'fade',
  headerShown: false,
  contentStyle: { backgroundColor: 'transparent' },
};

/**
 * Kurze Auswahl als Sheet von unten mit Griff, das man nach unten wegziehen kann.
 * Nur für Inhalte ohne Tastatur, die Höhe passt sich dem Inhalt an.
 */
export const sheetOptions: NativeStackNavigationOptions = {
  presentation: 'formSheet',
  sheetAllowedDetents: 'fitToContents',
  // Der Griff-Strich kommt als eigene Komponente (SheetGrabber), Android zeigt den nativen nicht.
  sheetGrabberVisible: false,
  sheetCornerRadius: 24,
  headerShown: false,
  contentStyle: { backgroundColor: colors.surface },
};

/**
 * Detailansicht als großes Sheet von unten, die App bleibt oben abgedunkelt sichtbar.
 * Wegziehen nach unten oder das X schließt sie. Nur für Inhalte ohne Tastatur.
 */
export const detailSheetOptions: NativeStackNavigationOptions = {
  presentation: 'formSheet',
  sheetAllowedDetents: [0.92],
  // Der Griff-Strich kommt als eigene Komponente (SheetGrabber), Android zeigt den nativen nicht.
  sheetGrabberVisible: false,
  sheetCornerRadius: 24,
  headerShown: false,
  contentStyle: { backgroundColor: colors.bg },
};
