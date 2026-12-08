import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing, typography } from '@/constants/theme';
import { WEEKDAY_LONG, WEEKDAY_SHORT } from '../logic';

type Props = {
  /** Wochentage (0 = Montag), an denen dieser Plan dran ist. */
  weekdays: number[];
  onPress: () => void;
};

/** Wochenleiste Mo bis So, in der die eingeplanten Tage eines Plans hervorgehoben sind. */
export function PlannedDays({ weekdays, onPress }: Props) {
  const label =
    weekdays.length === 0
      ? 'Noch an keinem Tag eingeplant'
      : `Geplant: ${weekdays.map((d) => WEEKDAY_LONG[d]).join(', ')}`;

  return (
    <Pressable accessibilityHint="Öffnet den Wochenplan" accessibilityLabel={label} accessibilityRole="button" onPress={onPress} style={styles.wrap}>
      <View style={styles.row}>
        {WEEKDAY_SHORT.map((name, weekday) => {
          const on = weekdays.includes(weekday);
          return (
            <View key={name} style={[styles.day, on && styles.dayOn]}>
              <Text style={[styles.text, on && styles.textOn]}>{name}</Text>
            </View>
          );
        })}
      </View>
      {weekdays.length === 0 && <Text style={styles.hint}>{label}. Tippen, um die Woche zu planen.</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  row: { flexDirection: 'row', gap: spacing.xs },
  day: { flex: 1, alignItems: 'center', paddingVertical: 6, borderRadius: radius.sm, backgroundColor: colors.surfaceRaised },
  dayOn: { backgroundColor: colors.accent },
  text: { ...typography.caption, color: colors.textSubtle },
  textOn: { color: colors.onAccent, fontWeight: '700' },
  hint: { ...typography.caption, color: colors.textMuted },
});
