import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { spacing } from '@/constants/theme';

type Props = {
  children: ReactNode;
  /** Als horizontal scrollbare Reihe anzeigen. Standard: umbrechen in mehreren Zeilen. */
  scroll?: boolean;
};

/**
 * Hüllt Chips in eine Zeile. Mit `scroll` wird horizontal gescrollt, ohne wird umgebrochen.
 * Spart Platz bei vielen Optionen (z. B. Muskeln, Equipment).
 */
export function ChipRow({ children, scroll = false }: Props) {
  if (!scroll) return <View style={styles.wrap}>{children}</View>;
  return (
    <ScrollView
      contentContainerStyle={styles.scroll}
      horizontal
      showsHorizontalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  scroll: { gap: spacing.sm, paddingRight: spacing.lg },
});
