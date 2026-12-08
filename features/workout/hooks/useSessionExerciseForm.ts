import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import { DEFAULT_REST_SEC, DEFAULT_TARGETS } from '@/features/training/constants';
import { getExercise } from '@/features/training/exerciseRepository';
import type { Exercise } from '@/features/training/types';
import { replaceExercise } from '../exerciseActions';
import { addExerciseToSession } from '../freeSession';
import { previousPerformance } from '../setRepository';

/** Zielwerte für eine Übung, die einmalig zu einer laufenden Einheit hinzukommt. */
export function useSessionExerciseForm(sessionId: number, exerciseId: number, replaceOrder?: number) {
  const db = useSQLiteContext();
  const router = useRouter();
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [sets, setSets] = useState<number | null>(3);
  const [reps, setReps] = useState<number | null>(10);
  const [weight, setWeight] = useState<number | null>(null);
  const [restSec, setRestSec] = useState<number | null>(DEFAULT_REST_SEC);

  useEffect(() => {
    let active = true;
    (async () => {
      const loaded = await getExercise(db, exerciseId);
      if (!loaded || !active) return;
      const last = await previousPerformance(db, exerciseId, sessionId);
      if (!active) return;
      const defaults = DEFAULT_TARGETS[loaded.mode];
      setSets(last?.sets.length || defaults.sets);
      setReps(last?.sets[0]?.reps ?? defaults.reps);
      // Letztes Arbeitsgewicht als Startwert, damit nichts neu getippt werden muss.
      setWeight(loaded.mode === 'weight_reps' ? (last?.sets.at(-1)?.weight ?? null) : null);
      setExercise(loaded);
    })();
    return () => {
      active = false;
    };
  }, [db, exerciseId, sessionId]);

  const save = async () => {
    if (!exercise) return;
    const targets = {
      sets: Math.max(1, sets ?? 1),
      reps: Math.max(1, reps ?? 1),
      weight: exercise.mode === 'weight_reps' ? weight : null,
      restSec: restSec ?? 0,
    };
    if (replaceOrder === undefined) await addExerciseToSession(db, sessionId, exercise, targets);
    else await replaceExercise(db, sessionId, replaceOrder, exercise, targets);
    router.back();
  };

  return { exercise, sets, setSets, reps, setReps, weight, setWeight, restSec, setRestSec, save };
}
