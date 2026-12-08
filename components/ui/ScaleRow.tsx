import * as Haptics from 'expo-haptics';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '@/constants/theme';

type Props = {
  label: string;
  values: number[];
  value: number | null;
  onChange: (value: number | null) => void;
  colorFor?: (value: number) => string;
};

/** Zeile mit wählbaren Zahlen, z. B. 0 bis 10. Ein zweiter Tap auf den gewählten Wert hebt ihn auf. */
export function ScaleRow({ label, values, value, onChange, colorFor }: Props) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.row}>
        {values.map((v) => {
          const active = v === value;
          const color = colorFor?.(v) ?? colors.accent;
          return (
            <Pressable
              key={v}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => {
                Haptics.selectionAsync();
                onChange(active ? null : v);
              }}
              style={[styles.cell, { borderColor: color }, active && { backgroundColor: color }]}>
              <Text style={[styles.cellText, active && styles.cellTextActive]}>{v}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  label: { color: colors.textMuted, fontSize: 12 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  cell: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellText: { color: colors.text, fontSize: 15, fontWeight: '600' },
  cellTextActive: { color: colors.onAccent },
});
