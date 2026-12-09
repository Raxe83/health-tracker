import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { KeyboardForm } from '@/components/ui/KeyboardForm';
import { colors } from '@/constants/theme';
import { toast } from '@/features/feedback/feedback';
import { ICONS } from '@/features/quick-actions/icons';
import { usePainThreshold } from '@/features/settings/usePainThreshold';
import { useExerciseImages } from '@/features/training/hooks/useExerciseImages';
import { ExerciseBlock } from '@/features/workout/components/ExerciseBlock';
import { ExerciseStrip } from '@/features/workout/components/ExerciseStrip';
import { RestTimerBar } from '@/features/workout/components/RestTimerBar';
import { groupSets } from '@/features/workout/evaluate';
import { useRestTimer } from '@/features/workout/hooks/useRestTimer';
import { useWorkout } from '@/features/workout/hooks/useWorkout';
import type { ExerciseGroup, WorkoutSet } from '@/features/workout/types';

/** Kurze Pause nach dem letzten Satz, damit der Haken sichtbar ist, bevor die nächste Übung kommt. */
const ADVANCE_DELAY_MS = 700;

const hasOpenSets = (g: ExerciseGroup) => g.sets.some((s) => !s.done && !s.skipped);
const keyOf = (g: ExerciseGroup | undefined) => g?.sets[0].id ?? null;

export default function WorkoutScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const sessionId = Number(id);
  const workout = useWorkout(sessionId);
  const timer = useRestTimer();
  const painThreshold = usePainThreshold();
  // Gewählte Übung über die ID ihres ersten Satzes: bleibt richtig, auch wenn sich die Reihenfolge ändert.
  const [selectedKey, setSelectedKey] = useState<number | null>(null);
  // Übungen vor dem Hinzufügen: danach springt die Ansicht zur neuen Übung, egal an welcher Stelle sie steht.
  const [knownKeys, setKnownKeys] = useState<number[] | null>(null);
  const endedAt = workout.detail?.session.endedAt;
  const { reload } = workout;
  const images = useExerciseImages(workout.detail?.sets.map((s) => s.exerciseId) ?? []);
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (advanceTimer.current) clearTimeout(advanceTimer.current);
    },
    [],
  );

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
  const firstOpen = groups.findIndex(hasOpenSets);
  const added = knownKeys === null ? -1 : groups.findIndex((g) => !knownKeys.includes(keyOf(g) as number));
  const selectedIndex = selectedKey === null ? -1 : groups.findIndex((g) => keyOf(g) === selectedKey);
  const current = Math.min(
    selectedIndex >= 0 ? selectedIndex : added >= 0 ? added : Math.max(firstOpen, 0),
    Math.max(groups.length - 1, 0),
  );
  const group = groups[current];

  // Nächste Übung mit offenen Sätzen: erst hinter der aktuellen, sonst von vorne.
  const laterOpen = groups.findIndex((g, i) => i > current && hasOpenSets(g));
  const nextOpen = laterOpen >= 0 ? laterOpen : groups.findIndex((g, i) => i !== current && hasOpenSets(g));
  const allDone = groups.length > 0 && !groups.some(hasOpenSets);

  const select = (index: number) => {
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
    setSelectedKey(keyOf(groups[index]));
    setKnownKeys(null);
  };

  /** Nach dem letzten offenen Satz einer Übung geht es automatisch zur nächsten Übung mit offenen Sätzen. */
  const advanceAfter = (set: WorkoutSet) => {
    if (!group || group.sets.some((s) => s.id !== set.id && !s.done && !s.skipped)) return;
    const later = groups.findIndex((g, i) => i > current && hasOpenSets(g));
    const next = later >= 0 ? later : groups.findIndex((g, i) => i !== current && hasOpenSets(g));
    if (next < 0) {
      toast.success('Alle Übungen erledigt');
      return;
    }
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
    const nextKey = keyOf(groups[next]);
    advanceTimer.current = setTimeout(() => {
      setSelectedKey(nextKey);
      setKnownKeys(null);
    }, ADVANCE_DELAY_MS);
  };

  /** Reihenfolge per Drag and Drop in einem eigenen Fenster ändern. */
  const openOrder = () => {
    if (group) setSelectedKey(keyOf(group));
    router.push({ pathname: '/workout-order', params: { sessionId: String(sessionId) } });
  };

  const addExercise = () => {
    setSelectedKey(null);
    setKnownKeys(groups.map((g) => keyOf(g) as number));
    router.push({ pathname: '/exercise-picker', params: { sessionId: String(sessionId) } });
  };

  const openInfo = () => router.push({ pathname: '/workout-info', params: { sessionId: String(sessionId) } });

  // Solange Übungen offen sind, führt der Knopf zur nächsten. Beenden gibt es erst, wenn alle durch sind.
  // Ist nur noch die aktuelle Übung offen, bleibt Beenden möglich: Offene Sätze werden dort abgefragt.
  const finishButton = (
    <Button
      disabled={workout.detail.sets.length === 0}
      label={`Training beenden (${doneCount} von ${plannedSets.length} Sätzen)`}
      onPress={() => router.push({ pathname: '/workout-finish', params: { id: String(sessionId) } })}
    />
  );
  const footer = timer.active ? (
    <RestTimerBar onAdjust={timer.adjust} onSkip={timer.skip} overtime={timer.overtime} remaining={timer.remaining} />
  ) : allDone || nextOpen < 0 ? (
    finishButton
  ) : (
    <Button label="Nächste Übung" onPress={() => select(nextOpen)} />
  );

  return (
    <KeyboardForm dense fill footer={footer}>
      <Stack.Screen
        options={{
          title: workout.detail.session.name,
          headerBackVisible: false,
          headerRight: () => (
            <Pressable accessibilityLabel="Infos zum Training" accessibilityRole="button" hitSlop={12} onPress={openInfo}>
              <SymbolView name={ICONS.info} size={24} tintColor={colors.text} />
            </Pressable>
          ),
        }}
      />
      {groups.length === 0 && (
        <Card>
          <EmptyState
            body={
              isFree
                ? 'Tippe oben auf das Plus und wähle deine erste Übung. Am Ende kannst du die Einheit als Plan speichern.'
                : 'Dieser Plan-Tag hat keine Übungen. Füge mit dem Plus oben eine hinzu.'
            }
            icon={ICONS.exercise}
            title="Noch keine Übung"
          />
        </Card>
      )}
      <ExerciseStrip
        groups={groups}
        images={images}
        onAdd={addExercise}
        onLongPress={groups.length > 1 ? openOrder : undefined}
        onSelect={select}
        selected={current}
      />

      {group && (
        <ExerciseBlock
          key={group.sets[0].id}
          group={group}
          image={images[group.exerciseId]}
          onAddSet={workout.appendSet}
          onPatch={(setId, patch) => {
            // Ansicht festhalten, damit Änderungen an Werten nicht die gewählte Übung wechseln.
            setSelectedKey(keyOf(group));
            workout.patchSet(setId, patch);
          }}
          onRemoveSet={workout.dropSet}
          onSetDone={(set) => {
            timer.start(set.restSec);
            advanceAfter(set);
          }}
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
    </KeyboardForm>
  );
}
