import { StyleSheet, Text, View } from 'react-native';

import { ProgressFill } from '@/components/ui/ProgressFill';
import { colors, radius, spacing } from '@/constants/theme';

type Props = { label: string; value: number; goal: number; color: string };

/** Balken für ein Makro mit Wert, Ziel und verbleibender Menge in Gramm. */
export function MacroBar({ label, value, goal, color }: Props) {
  const pct = goal > 0 ? Math.min(value / goal, 1) : 0;
  const left = Math.round(goal - value);

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.numbers}>
          {Math.round(value)} / {Math.round(goal)} g
          <Text style={styles.left}>{left >= 0 ? `  (noch ${left})` : `  (${-left} drüber)`}</Text>
        </Text>
      </View>
      <View style={styles.track}>
        <ProgressFill ratio={pct} style={[styles.fill, { backgroundColor: color }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  label: { color: colors.text, fontSize: 14, fontWeight: '600' },
  numbers: { color: colors.text, fontSize: 14 },
  left: { color: colors.textMuted, fontSize: 12 },
  track: { height: 8, borderRadius: radius.sm, backgroundColor: colors.surfaceRaised, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.sm },
});
