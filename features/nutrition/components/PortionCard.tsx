import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card, SectionTitle } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { FormInput } from '@/components/ui/FormInput';
import { colors, radius, spacing, typography } from '@/constants/theme';
import { parseNumber } from '../format';
import { SERVING_NAMES, servingCount } from '../serving';
import type { Food } from '../types';

type Props = {
  food: Food;
  grams: number | null;
  /** Setzt die Menge, z. B. nach Plus oder Minus. */
  onGrams: (grams: number) => void;
  onSaveServing: (grams: number, label: string | null) => void;
};

/** Mengen in ganzen Portionen erfassen und festlegen, was eine Portion ist. */
export function PortionCard({ food, grams, onGrams, onSaveServing }: Props) {
  const [editing, setEditing] = useState(false);
  const unit = food.servingG;
  const name = food.servingLabel || 'Portion';
  const count = unit ? Math.round(((grams ?? 0) / unit) * 100) / 100 : 0;

  const choose = (portions: number) => {
    if (!unit) return;
    Haptics.selectionAsync();
    onGrams(Math.round(portions * unit * 10) / 10);
  };

  return (
    <Card>
      <SectionTitle>Portion</SectionTitle>
      {unit ? (
        <>
          <View style={styles.stepper}>
            <StepButton
              disabled={count <= 1}
              label="Eine Portion weniger"
              onPress={() => choose(Math.max(1, Math.ceil(count) - 1))}
              sign="−"
            />
            <View style={styles.middle}>
              <Text style={styles.count}>{servingCount(count, food.servingLabel)}</Text>
              <Text style={styles.hint}>
                1 {name} = {String(unit).replace('.', ',')} g
              </Text>
            </View>
            <StepButton label="Eine Portion mehr" onPress={() => choose(Math.floor(count) + 1)} sign="+" />
          </View>
        </>
      ) : (
        <Text style={styles.hint}>
          Für dieses Lebensmittel ist keine Portion hinterlegt. Leg sie einmal fest, dann zählst du nur noch mit Plus.
        </Text>
      )}

      {editing ? (
        <ServingEditor
          food={food}
          onSave={(g, label) => {
            onSaveServing(g, label);
            setEditing(false);
          }}
        />
      ) : (
        <Button
          label={unit ? 'Portion ändern' : 'Portion festlegen'}
          onPress={() => setEditing(true)}
          size="sm"
          variant="tertiary"
        />
      )}
    </Card>
  );
}

function ServingEditor({ food, onSave }: { food: Food; onSave: (grams: number, label: string | null) => void }) {
  const [label, setLabel] = useState(food.servingLabel || 'Portion');
  const [text, setText] = useState(food.servingG ? String(food.servingG).replace('.', ',') : '');
  const grams = parseNumber(text);

  return (
    <View style={styles.editor}>
      <View style={styles.chips}>
        {SERVING_NAMES.map((n) => (
          <Chip key={n} label={n} onPress={() => setLabel(n)} selected={label === n} />
        ))}
      </View>
      <FormInput keyboardType="decimal-pad" onChangeText={setText} placeholder={`Gewicht: 1 ${label} in Gramm`} value={text} />
      <Text style={styles.hint}>
        Steht meist auf der Packung. Sonst Packungsgewicht durch die Anzahl der Scheiben oder Stücke teilen.
      </Text>
      <Button
        disabled={!grams || grams <= 0}
        label="Portion speichern"
        onPress={() => grams && onSave(grams, label === 'Portion' ? null : label)}
        variant="secondary"
      />
    </View>
  );
}

function StepButton({ sign, label, onPress, disabled }: { sign: string; label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.step, pressed && styles.pressed, disabled && styles.disabled]}>
      <Text style={styles.sign}>{sign}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  stepper: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  middle: { flex: 1, alignItems: 'center', gap: 2 },
  count: { ...typography.h2, color: colors.text },
  hint: { ...typography.caption, color: colors.textMuted },
  step: {
    width: 56,
    height: 56,
    borderRadius: radius.md,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sign: { color: colors.onAccent, fontSize: 30, fontWeight: '700', lineHeight: 34 },
  pressed: { opacity: 0.8 },
  disabled: { opacity: 0.35 },
  editor: { gap: spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
