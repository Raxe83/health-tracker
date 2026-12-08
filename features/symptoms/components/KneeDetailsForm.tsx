import { StyleSheet, Text, TextInput, View } from 'react-native';

import { Chip } from '@/components/ui/Chip';
import { colors, radius, spacing } from '@/constants/theme';
import { KNEE_FLAGS } from '../constants';
import type { KneeDetails } from '../types';

type Props = {
  value: KneeDetails;
  onChange: (value: KneeDetails) => void;
};

export function KneeDetailsForm({ value, onChange }: Props) {
  const setFlexion = (text: string) => {
    const digits = text.replace(/[^0-9]/g, '');
    onChange({ ...value, flexionDeg: digits ? Math.min(Number(digits), 180) : null });
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.chips}>
        {KNEE_FLAGS.map(({ key, label }) => (
          <Chip
            key={key}
            label={label}
            selected={value[key]}
            onPress={() => onChange({ ...value, [key]: !value[key] })}
          />
        ))}
      </View>
      <View style={styles.flexionRow}>
        <Text style={styles.label}>Beugung in Grad</Text>
        <TextInput
          keyboardType="number-pad"
          maxLength={3}
          onChangeText={setFlexion}
          placeholder="z. B. 110"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
          value={value.flexionDeg === null ? '' : String(value.flexionDeg)}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  flexionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { color: colors.text, fontSize: 15 },
  input: {
    width: 120,
    minHeight: 44,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceRaised,
    color: colors.text,
    paddingHorizontal: spacing.md,
    fontSize: 16,
    textAlign: 'right',
  },
});
