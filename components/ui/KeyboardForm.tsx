import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { KeyboardAwareScrollView, KeyboardStickyView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, spacing } from '@/constants/theme';

/** Abstand zwischen fokussiertem Feld und Tastatur, damit der Footer nichts verdeckt. */
const FOCUS_CLEARANCE = 112;

type Props = {
  children: ReactNode;
  footer?: ReactNode;
};

/**
 * Formular-Gerüst: scrollt das fokussierte Feld über die Tastatur und
 * hält den Footer (Speichern-Button) direkt über der Tastatur sichtbar.
 */
export function KeyboardForm({ children, footer }: Props) {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.flex}>
      <KeyboardAwareScrollView
        bottomOffset={FOCUS_CLEARANCE}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        style={styles.flex}>
        {children}
      </KeyboardAwareScrollView>
      {footer ? (
        <KeyboardStickyView offset={{ closed: 0, opened: insets.bottom }}>
          <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>{footer}</View>
        </KeyboardStickyView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, gap: spacing.lg },
  footer: {
    padding: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.bg,
  },
});
