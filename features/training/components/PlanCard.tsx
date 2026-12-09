import { SymbolView } from 'expo-symbols';
import { StyleSheet, Text, View } from 'react-native';

import { PressableScale } from '@/components/ui/PressableScale';
import { colors, radius, spacing } from '@/constants/theme';
import { ICONS } from '@/features/quick-actions/icons';
import type { PlanSummary } from '../types';
import { BodyMap } from './BodyMap';

type Props = { plan: PlanSummary; onPress: () => void };

/** Plan als Zeile mit Körperkarte, Kennzahlen und Pfeil. Reha steht als kleine Marke am Namen. */
export function PlanCard({ plan, onPress }: Props) {
  return (
    <PressableScale accessibilityRole="button" onPress={onPress} style={styles.card}>
      <BodyMap height={96} primary={plan.primaryMuscles} secondary={plan.secondaryMuscles} />
      <View style={styles.body}>
        {plan.isRehab && <Text style={styles.tag}>Reha</Text>}
        <Text numberOfLines={2} style={styles.name}>
          {plan.name}
        </Text>
        <View style={styles.facts}>
          <Fact label={plan.dayCount === 1 ? 'Tag' : 'Tage'} value={plan.dayCount} />
          <Fact label="Übungen" value={plan.exerciseCount} />
        </View>
      </View>
      <SymbolView name={ICONS.chevron} size={20} tintColor={colors.textMuted} />
    </PressableScale>
  );
}

function Fact({ value, label }: { value: number; label: string }) {
  return (
    <Text style={styles.fact}>
      <Text style={styles.factValue}>{value}</Text> {label}
    </Text>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 112,
    padding: spacing.md,
    backgroundColor: colors.surfaceRaised,
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
  body: { flex: 1, gap: 4, alignItems: 'flex-start' },
  name: { color: colors.text, fontSize: 17, fontWeight: '700' },
  facts: { flexDirection: 'row', gap: spacing.md },
  fact: { color: colors.textMuted, fontSize: 13 },
  factValue: { color: colors.text, fontWeight: '800', fontVariant: ['tabular-nums'] },
  tag: {
    color: colors.accent,
    backgroundColor: colors.accentSoft,
    fontSize: 11,
    fontWeight: '700',
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    overflow: 'hidden',
  },
});
