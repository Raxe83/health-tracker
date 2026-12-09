import * as Haptics from 'expo-haptics';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, Keyframe, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, elevation, radius, spacing, typography } from '@/constants/theme';
import { Confetti } from './Confetti';
import { hideToast, type ToastKind } from './feedback';
import { useCurrentToast } from './useFeedback';

const DURATION = 2600;

const KINDS: Record<ToastKind, { color: string; tint: string; icon: SymbolViewProps['name'] }> = {
  success: {
    color: colors.success,
    tint: colors.surfaceRaised,
    icon: { ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' },
  },
  error: {
    color: colors.danger,
    tint: '#2A1616',
    icon: { ios: 'exclamationmark.circle.fill', android: 'error', web: 'error' },
  },
  deleted: {
    color: colors.danger,
    tint: '#2A1616',
    icon: { ios: 'trash.fill', android: 'delete', web: 'delete' },
  },
  info: {
    color: colors.info,
    tint: colors.surfaceRaised,
    icon: { ios: 'info.circle.fill', android: 'info', web: 'info' },
  },
};

// Gleitet ruhig ein Stück von oben herein und wird dabei scharf, ohne Überschwingen.
const ENTER = new Keyframe({
  0: { opacity: 0, transform: [{ translateY: -18 }, { scale: 0.94 }] },
  100: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }], easing: Easing.out(Easing.cubic) },
}).duration(280);

const EXIT = new Keyframe({
  0: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] },
  100: { opacity: 0, transform: [{ translateY: -10 }, { scale: 0.97 }], easing: Easing.in(Easing.quad) },
}).duration(180);

/** Symbol, das beim Erscheinen kurz aufploppt. Bei Erfolg mit Konfetti, bei Fehler mit kurzem Wackeln. */
function ToastIcon({ kind }: { kind: ToastKind }) {
  const scale = useSharedValue(0.3);
  const shake = useSharedValue(0);

  useEffect(() => {
    scale.set(withDelay(80, withSpring(1, { damping: 9, stiffness: 260 })));
    if (kind === 'error' || kind === 'deleted') {
      shake.set(
        withDelay(
          140,
          withSequence(
            withTiming(-5, { duration: 50 }),
            withTiming(5, { duration: 70 }),
            withTiming(-3, { duration: 60 }),
            withTiming(0, { duration: 50 }),
          ),
        ),
      );
    }
  }, [kind, scale, shake]);

  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }, { translateX: shake.value }] }));

  return (
    <View>
      {kind === 'success' && <Confetti />}
      <Animated.View style={style}>
        <SymbolView name={KINDS[kind].icon} size={22} tintColor={KINDS[kind].color} />
      </Animated.View>
    </View>
  );
}

/** Kurze Rückmeldung oben am Bildschirm. Verschwindet von selbst oder beim Antippen. */
export function ToastHost() {
  const toast = useCurrentToast();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!toast) return;
    if (toast.kind === 'success') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    if (toast.kind === 'error') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    if (toast.kind === 'deleted') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const timer = setTimeout(() => hideToast(toast.id), DURATION);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { top: insets.top + spacing.sm }]}>
      {toast && (
        <Animated.View entering={ENTER} exiting={EXIT} key={toast.id}>
          <Pressable
            accessibilityLiveRegion="polite"
            accessibilityRole="alert"
            onPress={() => hideToast(toast.id)}
            style={[styles.toast, { backgroundColor: KINDS[toast.kind].tint }, toast.kind !== 'success' && toast.kind !== 'info' && styles.danger]}>
            <ToastIcon kind={toast.kind} />
            <Text style={styles.text}>{toast.message}</Text>
          </Pressable>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: spacing.lg, right: spacing.lg, alignItems: 'center' },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    ...elevation.high,
  },
  danger: { borderColor: 'rgba(248,113,113,0.5)' },
  text: { ...typography.bodyStrong, color: colors.text, flexShrink: 1 },
});
