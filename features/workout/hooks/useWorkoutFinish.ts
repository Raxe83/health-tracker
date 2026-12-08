import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Alert } from 'react-native';

import { updatePlanItem } from '@/features/training/planRepository';
import type { PlanSuggestion } from '../evaluate';
import { finishSession } from '../sessionRepository';
import { markOpenSetsDone } from '../setRepository';
import type { ExerciseGroup, WorkoutDetail } from '../types';

export function useWorkoutFinish(detail: WorkoutDetail | null, reload: () => Promise<void>) {
  const db = useSQLiteContext();
  const [feeling, setFeeling] = useState<number | null>(null);
  const [note, setNote] = useState('');
  const [loggedType, setLoggedType] = useState<string | null>(null);
  const [applied, setApplied] = useState<number[]>([]);

  const openSets = detail?.sets.filter((set) => !set.done && !set.skipped).length ?? 0;
  const openLabel = openSets === 1 ? '1 Satz ist nicht abgehakt' : `${openSets} Sätze sind nicht abgehakt`;
  const explanation = 'Für Muskeln, Volumen und Bestwerte zählen nur abgehakte Sätze.';

  const complete = async (countOpen: boolean) => {
    if (!detail) return;
    let finished = detail;
    if (countOpen) {
      await markOpenSetsDone(db, detail.session.id);
      finished = { ...detail, sets: detail.sets.map((set) => (set.skipped ? set : { ...set, done: true })) };
    }
    const type = await finishSession(db, finished, {
      feeling: feeling ?? detail.session.feeling,
      note: note.trim() || null,
    });
    setLoggedType(type);
    await reload();
  };

  const finish = () => {
    if (openSets === 0) {
      complete(false);
      return;
    }
    Alert.alert(openLabel, explanation, [
      { text: 'Abbrechen', style: 'cancel' },
      { text: 'Nicht zählen', onPress: () => complete(false) },
      { text: 'Als erledigt zählen', onPress: () => complete(true) },
    ]);
  };

  /** Für bereits abgeschlossene Einheiten, in denen das Abhaken vergessen wurde. */
  const countOpenSets = () => {
    if (!detail) return;
    Alert.alert('Als erledigt zählen?', `${openLabel}. Sie werden mit den eingetragenen Werten gezählt.`, [
      { text: 'Abbrechen', style: 'cancel' },
      {
        text: 'Zählen',
        onPress: async () => {
          await markOpenSetsDone(db, detail.session.id);
          await reload();
        },
      },
    ]);
  };

  const applySuggestion = async (group: ExerciseGroup, suggestion: PlanSuggestion) => {
    if (group.planExerciseId === null) return;
    await updatePlanItem(db, group.planExerciseId, {
      sets: suggestion.sets,
      reps: suggestion.reps,
      weight: suggestion.weight,
      restSec: group.sets[0].restSec,
    });
    setApplied((prev) => [...prev, group.planExerciseId as number]);
  };

  return { feeling, setFeeling, note, setNote, loggedType, applied, finish, applySuggestion, openSets, openLabel, countOpenSets };
}
