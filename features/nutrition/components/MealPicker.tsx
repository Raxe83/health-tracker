import { StyleSheet, Text, View } from 'react-native';

import { Card, SectionTitle } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { colors, spacing, typography } from '@/constants/theme';
import { MEALS } from '../constants';
import type { MealType } from '../types';

type Props = {
  value: MealType | null;
  onChange: (meal: MealType | null) => void;
  /** Erlaubt das Abwählen: dann wird nur das Lebensmittel gespeichert. */
  optional?: boolean;
};

export function MealPicker({ value, onChange, optional }: Props) {
  return (
    <Card>
      <SectionTitle>Mahlzeit</SectionTitle>
      <View style={styles.chips}>
        {MEALS.map((m) => (
          <Chip
            key={m.key}
            label={m.label}
            onPress={() => onChange(optional && value === m.key ? null : m.key)}
            selected={value === m.key}
          />
        ))}
      </View>
      {optional && (
        <Text style={styles.hint}>
          {value
            ? 'Erneut antippen, um die Mahlzeit abzuwählen.'
            : 'Keine Mahlzeit gewählt: Es wird nur das Lebensmittel gespeichert und nichts für den Tag gezählt.'}
        </Text>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  hint: { ...typography.caption, color: colors.textMuted },
});
