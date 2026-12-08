import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, severityColor, spacing } from '@/constants/theme';
import { weekdayShort } from '@/utils/date';
import type { DailyMax } from '../types';

const MAX_HEIGHT = 72;

export function TrendBars({ days }: { days: DailyMax[] }) {
  return (
    <View style={styles.row}>
      {days.map(({ key, max }) => (
        <View key={key} style={styles.column}>
          <View style={styles.track}>
            {max !== null && (
              <View
                style={[
                  styles.bar,
                  {
                    height: Math.max(6, (max / 10) * MAX_HEIGHT),
                    backgroundColor: severityColor(max),
                  },
                ]}
              />
            )}
          </View>
          <Text style={styles.value}>{max ?? '-'}</Text>
          <Text style={styles.label}>{weekdayShort(key)}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm },
  column: { flex: 1, alignItems: 'center', gap: spacing.xs },
  track: { height: MAX_HEIGHT, justifyContent: 'flex-end', width: '100%', alignItems: 'center' },
  bar: { width: '70%', borderRadius: radius.sm },
  value: { color: colors.text, fontSize: 13, fontWeight: '600' },
  label: { color: colors.textMuted, fontSize: 12 },
});
