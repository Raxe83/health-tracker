import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '@/constants/theme';
import { formatClock } from '../format';

type Props = {
  remaining: number;
  overtime: number;
  onAdjust: (seconds: number) => void;
  onSkip: () => void;
};

export function RestTimerBar({ remaining, overtime, onAdjust, onSkip }: Props) {
  const over = overtime > 0 || remaining === 0;
  return (
    <View style={styles.bar}>
      <Pressable accessibilityLabel="15 Sekunden weniger" onPress={() => onAdjust(-15)} style={styles.small}>
        <Text style={styles.smallText}>-15</Text>
      </Pressable>
      <View style={styles.center}>
        <Text style={styles.label}>{over ? 'Pause vorbei' : 'Pause'}</Text>
        <Text style={[styles.time, over && styles.timeOver]}>
          {over ? `+${formatClock(overtime)}` : formatClock(remaining)}
        </Text>
      </View>
      <Pressable accessibilityLabel="15 Sekunden mehr" onPress={() => onAdjust(15)} style={styles.small}>
        <Text style={styles.smallText}>+15</Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={onSkip} style={styles.skip}>
        <Text style={styles.skipText}>Weiter</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  center: { flex: 1, alignItems: 'center' },
  label: { color: colors.textMuted, fontSize: 12 },
  time: { color: colors.accent, fontSize: 34, fontWeight: '600' },
  timeOver: { color: colors.text },
  small: {
    minWidth: 52,
    minHeight: 52,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallText: { color: colors.text, fontSize: 15, fontWeight: '600' },
  skip: {
    minHeight: 52,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipText: { color: colors.onAccent, fontSize: 16, fontWeight: '600' },
});
