import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';

import { colors, radius, severityColor, spacing } from '@/constants/theme';
import { weekdayShort } from '@/utils/date';
import type { DailyMax } from '../types';

/**
 * Höchster Wert je Tag als Säulen in der Ampelfarbe, auf einer dezenten Spur wie die Balken im Ernährungstab.
 * Bei mehr als sieben Tagen rücken die Säulen enger zusammen und die Schrift wird kleiner.
 */
type Props = {
  days: DailyMax[];
  /** Höhe der Spur, Standard 72. */
  height?: number;
  /** Wochentage unter den Säulen, Standard an. */
  showLabels?: boolean;
};

export function TrendBars({ days, height = 72, showLabels = true }: Props) {
  const dense = days.length > 7;
  return (
    <View style={[styles.row, { gap: dense ? 3 : spacing.sm }]}>
      {days.map(({ key, max }, i) => (
        <View key={key} style={styles.column}>
          <View style={[styles.track, { height, width: dense ? '80%' : '62%' }]}>
            {max !== null && (
              <Animated.View
                entering={FadeInUp.delay(i * 25).duration(300)}
                style={[styles.bar, { height: Math.max(6, (max / 10) * height), backgroundColor: severityColor(max) }]}
              />
            )}
          </View>
          <Text style={[styles.value, dense && styles.small]}>{max ?? '-'}</Text>
          {showLabels && (
            <Text numberOfLines={1} style={[styles.label, dense && styles.small]}>
              {weekdayShort(key)}
            </Text>
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  column: { flex: 1, alignItems: 'center', gap: spacing.xs },
  track: {
    justifyContent: 'flex-end',
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceRaised,
    overflow: 'hidden',
  },
  bar: { width: '100%', borderRadius: radius.pill },
  value: { color: colors.text, fontSize: 13, fontWeight: '700', fontVariant: ['tabular-nums'] },
  label: { color: colors.textMuted, fontSize: 12 },
  small: { fontSize: 10 },
});
