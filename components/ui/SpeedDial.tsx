import * as Haptics from 'expo-haptics';
import { useFocusEffect } from 'expo-router';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useCallback, useState, type ReactNode } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '@/constants/theme';

export type SpeedDialAction = {
  key: string;
  label: string;
  icon: SymbolViewProps['name'];
  onPress: () => void;
  onLongPress?: () => void;
};

type Props = {
  actions: SpeedDialAction[];
  caption?: string;
  /** Weitere Buttons über dem FAB, solange das Menü zu ist. */
  extras?: ReactNode;
};

const FAB_SIZE = 60;

/** Schwebender Button unten rechts, öffnet ein Menü mit Schnellaktionen. */
export function SpeedDial({ actions, caption, extras }: Props) {
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [progress] = useState(() => new Animated.Value(0));

  const animateTo = (toValue: 0 | 1, onDone?: () => void) =>
    Animated.timing(progress, { toValue, duration: toValue ? 180 : 140, useNativeDriver: true }).start(
      ({ finished }) => finished && onDone?.(),
    );

  const openMenu = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setMounted(true);
    setOpen(true);
    animateTo(1);
  };

  const closeMenu = () => {
    setOpen(false);
    animateTo(0, () => setMounted(false));
  };

  const run = (handler: () => void) => {
    closeMenu();
    handler();
  };

  // Beim Verlassen des Screens (z. B. Tabwechsel) schließt sich das Menü ohne Animation.
  useFocusEffect(
    useCallback(
      () => () => {
        progress.setValue(0);
        setOpen(false);
        setMounted(false);
      },
      [progress],
    ),
  );

  const rotate = progress.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '45deg'] });
  const lift = progress.interpolate({ inputRange: [0, 1], outputRange: [16, 0] });

  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      {mounted && (
        <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: progress }]}>
          <Pressable accessibilityLabel="Menü schließen" onPress={closeMenu} style={StyleSheet.absoluteFill} />
        </Animated.View>
      )}

      <View pointerEvents="box-none" style={styles.stack}>
        {!mounted && extras}
        {mounted && (
          <Animated.View style={[styles.menu, { opacity: progress, transform: [{ translateY: lift }] }]}>
            {caption ? <Text style={styles.caption}>{caption}</Text> : null}
            {actions.map((action) => (
              <Pressable
                key={action.key}
                accessibilityRole="button"
                onLongPress={action.onLongPress && (() => run(action.onLongPress!))}
                onPress={() => run(action.onPress)}
                style={({ pressed }) => [styles.item, pressed && styles.pressed]}>
                <Text style={styles.itemLabel}>{action.label}</Text>
                <View style={styles.itemIcon}>
                  <SymbolView name={action.icon} size={22} tintColor={colors.onAccent} />
                </View>
              </Pressable>
            ))}
          </Animated.View>
        )}

        <Pressable
          accessibilityLabel={open ? 'Schnellaktionen schließen' : 'Schnellaktionen öffnen'}
          accessibilityRole="button"
          onPress={open ? closeMenu : openMenu}
          style={({ pressed }) => [styles.fab, pressed && styles.pressed]}>
          <Animated.Text style={[styles.fabPlus, { transform: [{ rotate }] }]}>+</Animated.Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { backgroundColor: 'rgba(0,0,0,0.6)' },
  stack: {
    position: 'absolute',
    right: spacing.lg,
    bottom: spacing.lg,
    alignItems: 'flex-end',
    gap: spacing.md,
  },
  menu: { alignItems: 'flex-end', gap: spacing.sm },
  caption: { color: colors.textMuted, fontSize: 12, marginBottom: spacing.xs },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 48,
    paddingLeft: spacing.lg,
    paddingRight: spacing.xs,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.border,
  },
  itemLabel: { color: colors.text, fontSize: 15, fontWeight: '600' },
  itemIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fab: {
    width: FAB_SIZE,
    height: FAB_SIZE,
    borderRadius: FAB_SIZE / 2,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
  },
  fabPlus: { color: colors.onAccent, fontSize: 34, fontWeight: '500', lineHeight: 38 },
  pressed: { opacity: 0.8 },
});
