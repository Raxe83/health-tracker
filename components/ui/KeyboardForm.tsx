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
  /** Liegt über Inhalt und Footer, z. B. die Warteansicht der AI. */
  overlay?: ReactNode;
  /** Kleinere Abstände, z. B. im laufenden Training. */
  dense?: boolean;
  /** Inhalt füllt mindestens die ganze Höhe, damit ein Kind mit flex: 1 den freien Platz einnimmt. */
  fill?: boolean;
};

/**
 * Formular-Gerüst: scrollt das fokussierte Feld über die Tastatur und
 * hält den Footer (Speichern-Button) direkt über der Tastatur sichtbar.
 */
export function KeyboardForm({ children, footer, overlay, dense, fill }: Props) {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.flex}>
      <KeyboardAwareScrollView
        bottomOffset={FOCUS_CLEARANCE}
        contentContainerStyle={[styles.content, dense && styles.dense, fill && styles.fill]}
        keyboardShouldPersistTaps="handled"
        style={styles.flex}>
        {children}
      </KeyboardAwareScrollView>
      {footer ? (
        <KeyboardStickyView offset={{ closed: 0, opened: insets.bottom }}>
          <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>{footer}</View>
        </KeyboardStickyView>
      ) : null}
      {overlay}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, gap: spacing.lg },
  dense: { padding: spacing.md, gap: spacing.md },
  fill: { flexGrow: 1 },
  footer: {
    padding: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.bg,
  },
});
