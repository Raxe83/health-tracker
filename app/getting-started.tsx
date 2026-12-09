import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { SymbolView } from 'expo-symbols';
import { useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Button } from '@/components/ui/Button';
import { ProgressFill } from '@/components/ui/ProgressFill';
import { SheetGrabber } from '@/components/ui/SheetGrabber';
import { colors, radius, spacing, typography } from '@/constants/theme';
import { toast } from '@/features/feedback/feedback';
import { EMPTY_GETTING_STARTED, hideGettingStarted, loadGettingStarted } from '@/features/onboarding/gettingStarted';
import { useFocusLoad } from '@/hooks/useFocusLoad';
import { useLeaveModal } from '@/hooks/useLeaveModal';

/** Sheet mit den ersten Schritten nach dem Onboarding. Ein Tipp schließt das Sheet und öffnet die passende Stelle. */
export default function GettingStartedSheet() {
  const router = useRouter();
  const db = useSQLiteContext();
  const leave = useLeaveModal();
  const load = useCallback(() => loadGettingStarted(db), [db]);
  const { steps } = useFocusLoad(EMPTY_GETTING_STARTED, load);
  const doneCount = steps.filter((s) => s.done).length;

  const hide = async () => {
    await hideGettingStarted(db);
    router.back();
    toast.info('Erste Schritte ausgeblendet');
  };

  return (
    <View style={styles.content}>
      <SheetGrabber />
      <View style={styles.head}>
        <Text style={styles.title}>Erste Schritte</Text>
        <Text style={styles.sub}>
          {doneCount} von {steps.length} erledigt
        </Text>
      </View>
      <View style={styles.track}>
        <ProgressFill ratio={steps.length ? doneCount / steps.length : 0} style={styles.fill} />
      </View>

      {steps.map((s, i) => (
        <Animated.View entering={FadeInDown.delay(60 * i).duration(260)} key={s.key}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ checked: s.done }}
            disabled={s.done}
            onPress={() => leave(s.href)}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
            <View style={[styles.check, s.done && styles.checkOn]}>
              {s.done && <SymbolView name={{ ios: 'checkmark', android: 'check', web: 'check' }} size={16} tintColor={colors.onAccent} />}
            </View>
            <View style={styles.text}>
              <Text style={[styles.stepTitle, s.done && styles.stepDone]}>{s.title}</Text>
              {!s.done && <Text style={styles.sub}>{s.text}</Text>}
            </View>
            {!s.done && <Text style={styles.chevron}>›</Text>}
          </Pressable>
        </Animated.View>
      ))}

      <Button label="Nicht mehr anzeigen" onPress={hide} size="sm" variant="tertiary" />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, paddingTop: 0, gap: spacing.sm, paddingBottom: spacing.xl },
  head: { gap: 2 },
  title: { ...typography.h2, color: colors.text },
  sub: { ...typography.caption, color: colors.textMuted },
  track: { height: 6, borderRadius: radius.pill, backgroundColor: colors.surfaceRaised, overflow: 'hidden', marginBottom: spacing.sm },
  fill: { borderRadius: radius.pill, backgroundColor: colors.accent },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 56,
    paddingHorizontal: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceRaised,
  },
  pressed: { opacity: 0.7 },
  check: {
    width: 26,
    height: 26,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  text: { flex: 1, gap: 2 },
  stepTitle: { ...typography.bodyStrong, color: colors.text },
  stepDone: { color: colors.textMuted, textDecorationLine: 'line-through' },
  chevron: { color: colors.textMuted, fontSize: 24 },
});
