import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, spacing } from '@/constants/theme';
import { QuickActionFab, type QuickActionTab } from '@/features/quick-actions/QuickActionFab';

/**
 * Gemeinsames Gerüst der Tab-Screens: scrollbarer Inhalt plus schwebender Schnellaktions-Button.
 * Die Tabs haben keine Kopfzeile, der große Titel im Inhalt ersetzt sie. Oben bleibt Platz für die Statusleiste.
 */
export function TabScreen({ tab, children }: { tab: QuickActionTab; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.md }]}>{children}</ScrollView>
      <QuickActionFab tab={tab} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  // Unten Platz lassen, damit der Button keine Inhalte verdeckt.
  content: { padding: spacing.lg, paddingBottom: 112, gap: spacing.md },
});
