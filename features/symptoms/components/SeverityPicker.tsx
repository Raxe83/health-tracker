import * as Haptics from 'expo-haptics';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, severityColor, spacing } from '@/constants/theme';

type Props = {
  value: number;
  onChange: (value: number) => void;
};

const LEVELS = Array.from({ length: 11 }, (_, i) => i);

export function SeverityPicker({ value, onChange }: Props) {
  const select = (level: number) => {
    Haptics.selectionAsync();
    onChange(level);
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.valueRow}>
        <Text style={[styles.value, { color: severityColor(value) }]}>{value}</Text>
        <Text style={styles.scale}>von 10</Text>
      </View>
      <View style={styles.row}>
        {LEVELS.map((level) => {
          const active = level === value;
          const color = severityColor(level);
          return (
            <Pressable
              key={level}
              accessibilityRole="button"
              accessibilityLabel={`Stärke ${level}`}
              accessibilityState={{ selected: active }}
              onPress={() => select(level)}
              style={[
                styles.cell,
                { borderColor: color },
                active && { backgroundColor: color },
              ]}>
              <Text style={[styles.cellText, active && styles.cellTextActive]}>{level}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  valueRow: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm },
  value: { fontSize: 56, fontWeight: '600' },
  scale: { color: colors.textMuted, fontSize: 16 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  cell: {
    width: 52,
    height: 52,
    borderRadius: radius.md,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  cellText: { color: colors.text, fontSize: 18, fontWeight: '600' },
  cellTextActive: { color: colors.onAccent },
});
