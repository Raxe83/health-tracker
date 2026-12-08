import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import { useFocusLoad } from '@/hooks/useFocusLoad';
import { listExercises } from '../exerciseRepository';
import { getPlanTree, listPlans } from '../planRepository';
import type { Exercise, ExerciseCategory, PlanSummary, PlanTree } from '../types';

export function useExercises(query: string, category?: ExerciseCategory, equipment?: string): Exercise[] {
  const db = useSQLiteContext();
  const load = useCallback(() => listExercises(db, { query, category, equipment }), [db, query, category, equipment]);
  return useFocusLoad<Exercise[]>([], load);
}

export function usePlans(): PlanSummary[] {
  const db = useSQLiteContext();
  const load = useCallback(() => listPlans(db), [db]);
  return useFocusLoad<PlanSummary[]>([], load);
}

/** Lädt einen Plan samt Tagen und Übungen und liefert `reload` für Änderungen im Screen. */
export function usePlanTree(planId: number) {
  const db = useSQLiteContext();
  const [tree, setTree] = useState<PlanTree | null>(null);

  const reload = useCallback(async () => {
    setTree(await getPlanTree(db, planId));
  }, [db, planId]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  return { tree, reload };
}
