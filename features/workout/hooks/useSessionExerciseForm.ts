import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import { DEFAULT_REST_SEC, DEFAULT_TARGETS } from '@/features/training/constants';
import { getExercise } from '@/features/training/exerciseRepository';
import type { Exercise } from '@/features/training/types';
import { replaceExercise } from '../exerciseActions';
import { addExerciseToSession } from '../freeSession';
import { groupSets } from '../evaluate';
import { getSessionDetail } from '../sessionRepository';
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
  // Namen der Übungen in der Einheit und gewählte Stelle (1 = ganz vorne). Standard: ans Ende.
  const [existing, setExisting] = useState<{ key: number; name: string; exerciseId: number; sets: number }[]>([]);
  const [position, setPosition] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const loaded = await getExercise(db, exerciseId);
      if (!loaded || !active) return;
      const last = await previousPerformance(db, exerciseId, sessionId);
      const detail = await getSessionDetail(db, sessionId);
      if (!active) return;
      setExisting(
        detail
          ? groupSets(detail.sets).map((g) => ({
              key: g.sets[0].id,
              name: g.name,
              exerciseId: g.exerciseId,
              sets: g.sets.filter((s) => !s.skipped).length,
            }))
          : [],
      );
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
    if (replaceOrder === undefined) await addExerciseToSession(db, sessionId, exercise, targets, (position ?? existing.length + 1) - 1);
    else await replaceExercise(db, sessionId, replaceOrder, exercise, targets);
    router.back();
  };

  return { exercise, existing, position: position ?? existing.length + 1, setPosition, sets, setSets, reps, setReps, weight, setWeight, restSec, setRestSec, save };
}
