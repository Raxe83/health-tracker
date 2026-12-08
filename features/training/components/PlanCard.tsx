import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '@/constants/theme';
import type { PlanSummary } from '../types';
import { BodyMap } from './BodyMap';

type Props = { plan: PlanSummary; onPress: () => void };

export function PlanCard({ plan, onPress }: Props) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.card}>
      <BodyMap height={96} primary={plan.primaryMuscles} secondary={plan.secondaryMuscles} />
      <View style={styles.body}>
        <Text style={styles.name}>{plan.name}</Text>
        <Text style={styles.meta}>
          {plan.dayCount} {plan.dayCount === 1 ? 'Tag' : 'Tage'}  ·  {plan.exerciseCount} Übungen
        </Text>
      </View>
      {plan.isRehab && <Text style={styles.tag}>Reha</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 112,
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  body: { flex: 1, gap: 2 },
  name: { color: colors.text, fontSize: 17, fontWeight: '600' },
  meta: { color: colors.textMuted, fontSize: 13 },
  tag: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '600',
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
});
