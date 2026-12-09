import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing, typography } from '@/constants/theme';
import { PressableScale } from './PressableScale';
import { SheetGrabber } from './SheetGrabber';

const CLOSE = { ios: 'xmark', android: 'close', web: 'close' } as const;

/**
 * Kopfzeile für Sheets und Modals ohne Navigationsleiste: Griff-Strich, Titel, optionale Unterzeile und Schließen.
 * Ohne onClose geht das X einfach zurück.
 */
export function SheetHeader({ title, sub, onClose }: { title: string; sub?: string; onClose?: () => void }) {
  const router = useRouter();
  return (
    <View>
      <SheetGrabber />
      <View style={styles.head}>
        <View style={styles.text}>
          <Text numberOfLines={2} style={styles.title}>
            {title}
          </Text>
          {sub ? <Text style={styles.sub}>{sub}</Text> : null}
        </View>
        <PressableScale accessibilityLabel="Schließen" accessibilityRole="button" hitSlop={8} onPress={onClose ?? (() => router.back())} style={styles.close}>
          <SymbolView name={CLOSE} size={20} tintColor={colors.text} />
        </PressableScale>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  head: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
  },
  text: { flex: 1, gap: 2 },
  title: { ...typography.h1, color: colors.text },
  sub: { ...typography.caption, color: colors.textMuted },
  close: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
