import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

import { colors, elevation, radius, spacing, typography } from '@/constants/theme';
import { closeDialog, type DialogButton, type DialogRequest } from './feedback';
import { useCurrentDialog } from './useFeedback';

/** Zeigt den obersten Dialog als eigene Karte mit abgedunkeltem Hintergrund, Ein- und Ausblenden animiert. */
export function DialogHost() {
  const request = useCurrentDialog();
  const [shown, setShown] = useState<DialogRequest | null>(null);
  const progress = useSharedValue(0);
  const busy = useRef(false);

  useEffect(() => {
    if (!request || request.id === shown?.id) return;
    setShown(request);
    busy.current = false;
    progress.value = 0;
    progress.value = withSpring(1, { damping: 18, stiffness: 260, mass: 0.8 });
    if (request.buttons.some((b) => b.style === 'destructive')) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    }
  }, [request, shown?.id, progress]);

  const finish = (id: number, button?: DialogButton) => {
    setShown(null);
    closeDialog(id);
    button?.onPress?.();
  };

  const press = (button?: DialogButton) => {
    if (!shown || busy.current) return;
    busy.current = true;
    const id = shown.id;
    progress.value = withTiming(0, { duration: 140, easing: Easing.in(Easing.quad) }, (ok) => {
      if (ok) runOnJS(finish)(id, button);
    });
  };

  const backdrop = useAnimatedStyle(() => ({ opacity: progress.value }));
  const card = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ scale: 0.92 + progress.value * 0.08 }],
  }));

  if (!shown) return null;
  // Zurück-Taste und Tippen daneben wirken wie Abbrechen. Bei einem einzelnen Button wie dieser,
  // damit dessen Aktion (z. B. Neustart nach dem Import) nie übersprungen wird.
  const cancel = shown.buttons.find((b) => b.style === 'cancel') ?? (shown.buttons.length === 1 ? shown.buttons[0] : null);
  const dismiss = () => {
    if (cancel) press(cancel);
  };
  const row = shown.buttons.length === 2;

  return (
    <Modal statusBarTranslucent transparent visible animationType="none" onRequestClose={dismiss}>
      <Animated.View style={[styles.backdrop, backdrop]}>
        <Pressable accessibilityLabel="Schließen" onPress={dismiss} style={StyleSheet.absoluteFill} />
      </Animated.View>
      <View pointerEvents="box-none" style={styles.center}>
        <Animated.View accessibilityViewIsModal style={[styles.card, card]}>
          <Text style={styles.title}>{shown.title}</Text>
          {shown.message ? <Text style={styles.message}>{shown.message}</Text> : null}
          <View style={[styles.buttons, row && styles.buttonsRow]}>
            {(row ? sortForRow(shown.buttons) : shown.buttons).map((button) => (
              <Pressable
                accessibilityRole="button"
                key={button.text}
                onPress={() => press(button)}
                style={({ pressed }) => [
                  styles.button,
                  row && styles.buttonRow,
                  buttonStyle(button, shown.buttons),
                  pressed && styles.pressed,
                ]}>
                <Text style={[styles.buttonText, textStyle(button, shown.buttons)]}>{button.text}</Text>
              </Pressable>
            ))}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

/** Bei zwei Buttons steht Abbrechen links, die Aktion rechts. */
const sortForRow = (buttons: DialogButton[]) =>
  [...buttons].sort((a, b) => (a.style === 'cancel' ? -1 : b.style === 'cancel' ? 1 : 0));

/** Die wichtigste Aktion ist die letzte, die weder Abbrechen noch Löschen ist. */
const isPrimary = (button: DialogButton, all: DialogButton[]) =>
  button === [...all].reverse().find((b) => b.style !== 'cancel' && b.style !== 'destructive');

function buttonStyle(button: DialogButton, all: DialogButton[]) {
  if (button.style === 'destructive') return styles.destructive;
  if (button.style === 'cancel') return styles.cancel;
  return isPrimary(button, all) ? styles.primary : styles.secondary;
}

function textStyle(button: DialogButton, all: DialogButton[]) {
  if (button.style === 'destructive') return styles.destructiveText;
  if (button.style === 'cancel') return styles.cancelText;
  return isPrimary(button, all) ? styles.primaryText : styles.secondaryText;
}

const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.65)' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: colors.surfaceRaised,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    padding: spacing.xl,
    gap: spacing.md,
    ...elevation.high,
  },
  title: { ...typography.h2, color: colors.text },
  message: { ...typography.body, color: colors.textMuted },
  buttons: { gap: spacing.sm, marginTop: spacing.sm },
  buttonsRow: { flexDirection: 'row' },
  button: { minHeight: 48, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.lg },
  buttonRow: { flex: 1 },
  primary: { backgroundColor: colors.accent },
  secondary: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderStrong },
  cancel: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.border },
  destructive: { backgroundColor: colors.danger },
  pressed: { opacity: 0.75 },
  buttonText: { ...typography.bodyStrong },
  primaryText: { color: colors.onAccent },
  secondaryText: { color: colors.text },
  cancelText: { color: colors.textMuted },
  destructiveText: { color: colors.onAccent },
});
