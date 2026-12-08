import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ampel, colors, radius, spacing } from '@/constants/theme';
import { formatPrevious } from '../format';
import type { ExerciseGroup, PreviousPerformance, SetPatch, WorkoutSet } from '../types';
import { useExerciseMuscles } from '@/features/training/hooks/useExerciseMuscles';
import { BodyMap } from '@/features/training/components/BodyMap';
import { ExerciseNotes } from './ExerciseNotes';
import { SetRow, SetTableHeader } from './SetRow';

type Props = {
  group: ExerciseGroup;
  previous: PreviousPerformance | null | undefined;
  painThreshold: number;
  onPatch: (setId: number, patch: SetPatch) => void;
  onSetDone: (set: WorkoutSet) => void;
  onAddSet: (last: WorkoutSet) => void;
  onRemoveSet: (setId: number) => void;
  onSkip: () => void;
  onUnskip: () => void;
  onReplace: () => void;
};

export function ExerciseBlock({
  group, previous, painThreshold, onPatch, onSetDone, onAddSet, onRemoveSet, onSkip, onUnskip, onReplace,
}: Props) {
  const router = useRouter();
  const muscles = useExerciseMuscles(group.exerciseId);
  const active = group.sets.filter((s) => !s.skipped);
  const skipped = group.sets.filter((s) => s.skipped);
  const last = active[active.length - 1];
  const nextOpen = active.find((s) => !s.done);
  const painful = active.some((s) => s.pain >= painThreshold);
  const hasDone = active.some((s) => s.done);
  const skipReason = skipped[0]?.skipReason;
  const skipPain = Math.max(0, ...skipped.map((s) => s.pain));

  return (
    <Card>
      <Pressable
        accessibilityLabel={`${group.name}: Details`}
        accessibilityRole="button"
        onPress={() => router.push({ pathname: '/exercise-detail', params: { id: String(group.exerciseId) } })}
        style={styles.head}>
        <View style={styles.headText}>
          <Text style={styles.name}>{group.name}</Text>
          {previous ? <Text style={styles.previous}>{formatPrevious(group.mode, previous)}</Text> : null}
        </View>
        <BodyMap height={56} primary={muscles.primary} secondary={muscles.secondary} />
      </Pressable>
      {painful && (
        <Text style={styles.warning}>
          Schmerz ab {painThreshold}: Gewicht senken oder Übung überspringen. Bei anhaltendem Schmerz Physio fragen.
        </Text>
      )}

      <ExerciseNotes exerciseId={group.exerciseId} sessionId={group.sets[0].sessionId} />

      {skipped.length > 0 && (
        <View style={styles.skipped}>
          <Text style={styles.skippedTitle}>
            {active.length === 0 ? 'Übung übersprungen' : `${skipped.length} Sätze übersprungen`}
          </Text>
          <Text style={styles.skippedText}>
            {skipReason ?? 'Ohne Grund'}
            {skipPain > 0 ? `, Schmerz ${skipPain} von 10` : ''}
          </Text>
          <Button label="Rückgängig" onPress={onUnskip} variant="secondary" />
        </View>
      )}

      {active.length > 0 && <SetTableHeader mode={group.mode} />}
      {active.map((set) => (
        <SetRow
          key={set.id}
          active={set.id === nextOpen?.id}
          set={set}
          onDone={() => onSetDone(set)}
          onPatch={(patch) => onPatch(set.id, patch)}
        />
      ))}

      {last && (
        <View style={styles.actions}>
          <View style={styles.action}>
            <Button label="Satz hinzufügen" onPress={() => onAddSet(last)} variant="secondary" />
          </View>
          {active.length > 1 && (
            <View style={styles.action}>
              <Button label="Satz entfernen" onPress={() => onRemoveSet(last.id)} variant="secondary" />
            </View>
          )}
        </View>
      )}

      <View style={styles.actions}>
        <View style={styles.action}>
          <Button label="Ersetzen" onPress={onReplace} variant="secondary" />
        </View>
        {active.length > 0 && (
          <View style={styles.action}>
            <Button label={hasDone ? 'Rest überspringen' : 'Überspringen'} onPress={onSkip} variant="secondary" />
          </View>
        )}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  headText: { flex: 1, gap: 2 },
  name: { color: colors.text, fontSize: 18, fontWeight: '600' },
  previous: { color: colors.textMuted, fontSize: 13 },
  warning: { color: colors.danger, fontSize: 13, lineHeight: 18 },
  skipped: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: ampel.same,
    backgroundColor: colors.surfaceRaised,
  },
  skippedTitle: { color: ampel.same, fontSize: 15, fontWeight: '600' },
  skippedText: { color: colors.text, fontSize: 14 },
  actions: { flexDirection: 'row', gap: spacing.sm },
  action: { flex: 1 },
});
