import { StyleSheet, Text, View } from 'react-native';

import { Card, CardHeader } from '@/components/ui/Card';
import { colors, radius, spacing } from '@/constants/theme';
import { ICONS } from '@/features/quick-actions/icons';
import { BodyMap } from '@/features/training/components/BodyMap';
import { useExerciseMuscleMap } from '@/features/training/hooks/useExerciseMuscleMap';
import { muscleLabel, type MuscleKey } from '@/features/training/muscles';
import type { ExerciseGroup } from '../types';

/**
 * Welche Muskeln in dieser Einheit wirklich gearbeitet haben: Körperkarte plus Liste mit der Zahl der
 * abgehakten Sätze. Hauptmuskeln zählen voll, Hilfsmuskeln nur als Hinweis. Übersprungene und offene Sätze zählen nicht.
 */
export function TrainedMusclesCard({ groups }: { groups: ExerciseGroup[] }) {
  const muscles = useExerciseMuscleMap(groups.map((g) => g.exerciseId));

  const primary = new Map<MuscleKey, number>();
  const secondary = new Set<MuscleKey>();
  for (const group of groups) {
    const done = group.sets.filter((s) => s.done).length;
    const entry = muscles[group.exerciseId];
    if (done === 0 || !entry) continue;
    for (const m of entry.primary) primary.set(m, (primary.get(m) ?? 0) + done);
    for (const m of entry.secondary) secondary.add(m);
  }
  const ranked = [...primary.entries()].sort((a, b) => b[1] - a[1]);
  const helpers = [...secondary].filter((m) => !primary.has(m));
  if (ranked.length === 0 && helpers.length === 0) return null;

  return (
    <Card>
      <CardHeader icon={ICONS.body} sub="Nur abgehakte Sätze zählen" title="Trainierte Muskeln" />
      <View style={styles.body}>
        <BodyMap height={150} primary={ranked.map(([m]) => m)} secondary={helpers} />
        <View style={styles.list}>
          {ranked.map(([m, count]) => (
            <View key={m} style={styles.row}>
              <Text style={styles.label}>{muscleLabel(m)}</Text>
              <Text style={styles.count}>
                {count} {count === 1 ? 'Satz' : 'Sätze'}
              </Text>
            </View>
          ))}
          {helpers.length > 0 && (
            <Text style={styles.helpers}>Dazu mitgearbeitet: {helpers.map(muscleLabel).join(', ')}</Text>
          )}
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  body: { flexDirection: 'row', gap: spacing.lg, alignItems: 'center' },
  list: { flex: 1, gap: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.sm,
    backgroundColor: colors.accentSoft,
  },
  label: { flex: 1, color: colors.accent, fontSize: 14, fontWeight: '700' },
  count: { color: colors.textMuted, fontSize: 12, fontVariant: ['tabular-nums'] },
  helpers: { color: colors.textMuted, fontSize: 12, lineHeight: 17 },
});
