import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, StyleSheet, Text } from 'react-native';

import { Button } from '@/components/ui/Button';
import { KeyboardForm } from '@/components/ui/KeyboardForm';
import { colors } from '@/constants/theme';
import { usePainThreshold } from '@/features/settings/usePainThreshold';
import { groupSets } from '@/features/workout/evaluate';
import { ExerciseBlock } from '@/features/workout/components/ExerciseBlock';
import { ExerciseStrip } from '@/features/workout/components/ExerciseStrip';
import { RestTimerBar } from '@/features/workout/components/RestTimerBar';
import { useRestTimer } from '@/features/workout/hooks/useRestTimer';
import { useWorkout } from '@/features/workout/hooks/useWorkout';

export default function WorkoutScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const sessionId = Number(id);
  const workout = useWorkout(sessionId);
  const timer = useRestTimer();
  const painThreshold = usePainThreshold();
  const [selected, setSelected] = useState<number | null>(null);
  // Anzahl der Übungen vor dem Hinzufügen: danach springt die Ansicht zur neuen Übung.
  const [addedFrom, setAddedFrom] = useState<number | null>(null);
  const endedAt = workout.detail?.session.endedAt;
  const { reload } = workout;

  // Nach dem Hinzufügen einer Übung (eigener Screen) neu laden.
  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  // Abgeschlossene Einheiten zeigen die Auswertung statt des Trainingsscreens.
  useEffect(() => {
    if (endedAt) router.replace({ pathname: '/workout-finish', params: { id: String(sessionId) } });
  }, [endedAt, router, sessionId]);

  if (!workout.detail) return null;
  const groups = groupSets(workout.detail.sets);
  const plannedSets = workout.detail.sets.filter((s) => !s.skipped);
  const doneCount = plannedSets.filter((s) => s.done).length;
  const isFree = workout.detail.session.planId === null;

  // Standard: erste Übung mit offenen Sätzen. Nach dem Hinzufügen die neue Übung.
  const firstOpen = groups.findIndex((g) => g.sets.some((s) => !s.done && !s.skipped));
  const jumpToNew = addedFrom !== null && groups.length > addedFrom ? groups.length - 1 : null;
  const current = Math.min(selected ?? jumpToNew ?? Math.max(firstOpen, 0), Math.max(groups.length - 1, 0));
  const group = groups[current];

  const select = (index: number) => {
    setSelected(index);
    setAddedFrom(null);
  };

  const addExercise = () => {
    setSelected(null);
    setAddedFrom(groups.length);
    router.push({ pathname: '/exercise-picker', params: { sessionId: String(sessionId) } });
  };

  const confirmDiscard = () =>
    Alert.alert('Training verwerfen?', 'Alle Eingaben dieser Einheit gehen verloren.', [
      { text: 'Abbrechen', style: 'cancel' },
      {
        text: 'Verwerfen',
        style: 'destructive',
        onPress: async () => {
          await workout.discard();
          router.back();
        },
      },
    ]);

  const footer = timer.active ? (
    <RestTimerBar onAdjust={timer.adjust} onSkip={timer.skip} overtime={timer.overtime} remaining={timer.remaining} />
  ) : (
    <Button
      disabled={workout.detail.sets.length === 0}
      label={`Training beenden (${doneCount} von ${plannedSets.length} Sätzen)`}
      onPress={() => router.push({ pathname: '/workout-finish', params: { id: String(sessionId) } })}
    />
  );

  return (
    <KeyboardForm footer={footer}>
      <Stack.Screen options={{ title: workout.detail.session.name }} />
      {groups.length === 0 ? (
        <Text style={styles.hint}>
          {isFree
            ? 'Freies Training: Füge deine erste Übung hinzu. Am Ende kannst du die Einheit als Plan speichern.'
            : 'Dieser Plan-Tag hat keine Übungen.'}
        </Text>
      ) : (
        <ExerciseStrip groups={groups} onSelect={select} selected={current} />
      )}

      {group && (
        <ExerciseBlock
          key={group.sets[0].itemOrder}
          group={group}
          onAddSet={workout.appendSet}
          onPatch={(setId, patch) => {
            // Ansicht festhalten, damit sie nach dem letzten Satz nicht von selbst weiterspringt.
            setSelected(current);
            workout.patchSet(setId, patch);
          }}
          onRemoveSet={workout.dropSet}
          onSetDone={(set) => timer.start(set.restSec)}
          painThreshold={painThreshold}
          previous={workout.previous[group.exerciseId]}
          onSkip={() =>
            router.push({
              pathname: '/exercise-skip',
              params: { sessionId: String(sessionId), itemOrder: String(group.sets[0].itemOrder), name: group.name },
            })
          }
          onUnskip={() => workout.unskip(group.sets[0].itemOrder)}
          onReplace={() =>
            router.push({
              pathname: '/exercise-picker',
              params: {
                sessionId: String(sessionId),
                replaceOrder: String(group.sets[0].itemOrder),
                replaceExerciseId: String(group.exerciseId),
              },
            })
          }
        />
      )}

      {group && current < groups.length - 1 && (
        <Button label="Nächste Übung" onPress={() => select(current + 1)} />
      )}
      <Button label="Übung hinzufügen" onPress={addExercise} variant="secondary" />
      <Button label="Training verwerfen" onPress={confirmDiscard} variant="danger" />
    </KeyboardForm>
  );
}

const styles = StyleSheet.create({
  hint: { color: colors.textMuted, fontSize: 13, lineHeight: 18 },
});
