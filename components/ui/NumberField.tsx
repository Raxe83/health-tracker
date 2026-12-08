import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { colors, radius, spacing } from '@/constants/theme';

type Props = {
  label: string;
  value: number | null;
  onChange: (value: number | null) => void;
  step?: number;
  min?: number;
  max?: number;
  unit?: string;
  /** Schmale Variante mit Beschriftung über dem Feld, für zwei Felder nebeneinander. */
  compact?: boolean;
  decimal?: boolean;
};

const round = (n: number) => Math.round(n * 100) / 100;

/** Zahlenfeld mit Plus/Minus-Tasten für schnelles Anpassen und Direkteingabe per Tastatur. */
export function NumberField({
  label,
  value,
  onChange,
  step = 1,
  min = 0,
  max = 100000,
  unit,
  decimal = false,
  compact = false,
}: Props) {
  // Wird bei Tastendruck erhöht, damit das (unkontrollierte) Feld den neuen Wert übernimmt.
  const [version, setVersion] = useState(0);

  const adjust = (delta: number) => {
    Haptics.selectionAsync();
    onChange(Math.min(max, Math.max(min, round((value ?? 0) + delta))));
    setVersion((v) => v + 1);
  };

  const parse = (text: string) => {
    const n = parseFloat(text.replace(',', '.'));
    onChange(Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : null);
  };

  return (
    <View style={compact ? styles.compactRow : styles.row}>
      <Text style={compact ? styles.compactLabel : styles.label}>{label}</Text>
      <View style={styles.controls}>
        <Pressable
          accessibilityLabel={`${label} verringern`}
          accessibilityRole="button"
          onPress={() => adjust(-step)}
          style={({ pressed }) => [styles.button, compact && styles.buttonCompact, pressed && styles.buttonPressed]}>
          <Text style={styles.buttonText}>−</Text>
        </Pressable>
        <TextInput
          key={version}
          defaultValue={value === null ? '' : String(value)}
          keyboardType={decimal ? 'decimal-pad' : 'number-pad'}
          onChangeText={parse}
          selectTextOnFocus
          style={[styles.input, compact && styles.inputCompact]}
        />
        <Pressable
          accessibilityLabel={`${label} erhöhen`}
          accessibilityRole="button"
          onPress={() => adjust(step)}
          style={({ pressed }) => [styles.button, compact && styles.buttonCompact, pressed && styles.buttonPressed]}>
          <Text style={styles.buttonText}>+</Text>
        </Pressable>
        {!compact && <Text style={styles.unit}>{unit ?? ''}</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  compactRow: { gap: spacing.xs },
  label: { color: colors.text, fontSize: 16, flexShrink: 1 },
  compactLabel: { color: colors.textMuted, fontSize: 12 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  button: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonCompact: { width: 40, height: 44 },
  buttonPressed: { backgroundColor: colors.accentSoft, borderColor: colors.accent },
  inputCompact: { width: 56, height: 44 },
  // Plus- und Minus-Zeichen deutlich sichtbar und gleich stark, über die ganze Fläche zentriert.
  buttonText: { color: colors.accent, fontSize: 28, fontWeight: '700', lineHeight: 32, textAlign: 'center' },
  input: {
    width: 72,
    height: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    color: colors.text,
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
  },
  unit: { color: colors.textMuted, fontSize: 14, width: 24 },
});
