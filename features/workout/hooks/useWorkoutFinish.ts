import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';

import { updatePlanItem } from '@/features/training/planRepository';
import type { PlanSuggestion } from '../evaluate';
import { finishSession } from '../sessionRepository';
import { markOpenSetsDone } from '../setRepository';
import type { ExerciseGroup, WorkoutDetail } from '../types';
import { dialog, toast } from '@/features/feedback/feedback';

export function useWorkoutFinish(detail: WorkoutDetail | null, reload: () => Promise<void>) {
  const db = useSQLiteContext();
  const [feeling, setFeeling] = useState<number | null>(null);
  const [note, setNote] = useState('');
  const [loggedType, setLoggedType] = useState<string | null>(null);
  const [applied, setApplied] = useState<number[]>([]);

  const openSets = detail?.sets.filter((set) => !set.done && !set.skipped).length ?? 0;
  const openLabel = openSets === 1 ? '1 Satz ist nicht abgehakt' : `${openSets} Sätze sind nicht abgehakt`;
  const explanation = 'Für Muskeln, Volumen und Bestwerte zählen nur abgehakte Sätze.';

  const complete = async (countOpen: boolean, afterwards?: () => void) => {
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
    toast.success('Training abgeschlossen');
    if (afterwards) {
      afterwards();
      return;
    }
    await reload();
  };

  /** Schließt das Training ab. Mit afterwards geht es danach direkt weiter, z. B. zurück zum Training-Tab. */
  const finish = (afterwards?: () => void) => {
    if (openSets === 0) {
      complete(false, afterwards);
      return;
    }
    dialog(openLabel, explanation, [
      { text: 'Abbrechen', style: 'cancel' },
      { text: 'Nicht zählen', onPress: () => complete(false, afterwards) },
      { text: 'Als erledigt zählen', onPress: () => complete(true, afterwards) },
    ]);
  };

  /** Für bereits abgeschlossene Einheiten, in denen das Abhaken vergessen wurde. */
  const countOpenSets = () => {
    if (!detail) return;
    dialog('Als erledigt zählen?', `${openLabel}. Sie werden mit den eingetragenen Werten gezählt.`, [
      { text: 'Abbrechen', style: 'cancel' },
      {
        text: 'Zählen',
        onPress: async () => {
          await markOpenSetsDone(db, detail.session.id);
          toast.success('Sätze gezählt');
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
