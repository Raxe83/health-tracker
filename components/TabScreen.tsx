import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { colors, spacing } from '@/constants/theme';
import { QuickActionFab, type QuickActionTab } from '@/features/quick-actions/QuickActionFab';

/** Gemeinsames Gerüst der Tab-Screens: scrollbarer Inhalt plus schwebender Schnellaktions-Button. */
export function TabScreen({ tab, children }: { tab: QuickActionTab; children: ReactNode }) {
  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>{children}</ScrollView>
      <QuickActionFab tab={tab} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  // Unten Platz lassen, damit der Button keine Inhalte verdeckt.
  content: { padding: spacing.lg, paddingBottom: 112, gap: spacing.md },
});
