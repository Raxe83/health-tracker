import { useSQLiteContext } from 'expo-sqlite';
import { useCallback } from 'react';

import { useFocusLoad } from '@/hooks/useFocusLoad';
import { lastSessionForPlan, lastSessionsByDay } from '@/features/workout/sessionRepository';
import { listExercises } from '../exerciseRepository';
import type { Exercise } from '../types';

export type PlanDetailExtras = {
  /** Übungen aus der Bibliothek, nach id, damit jede Zeile Muskeln und Equipment zeigen kann. */
  exerciseMap: Map<number, Exercise>;
  /** Letzte beendete Session je Plan-Tag. */
  lastByDay: Map<number, string>;
  /** Letzte beendete Session des Plans insgesamt, für den Kopfbereich. */
  lastSession: string | null;
};

const EMPTY: PlanDetailExtras = { exerciseMap: new Map(), lastByDay: new Map(), lastSession: null };

/** Zusätze für die Plan-Detailansicht, laden parallel und einmalig beim Fokus. */
export function usePlanDetail(planId: number): PlanDetailExtras {
  const db = useSQLiteContext();
  const load = useCallback(async (): Promise<PlanDetailExtras> => {
    const [exercises, lastByDay, lastSession] = await Promise.all([
      listExercises(db, {}),
      lastSessionsByDay(db, planId),
      lastSessionForPlan(db, planId),
    ]);
    return {
      exerciseMap: new Map(exercises.map((e) => [e.id, e])),
      lastByDay,
      lastSession,
    };
  }, [db, planId]);
  return useFocusLoad<PlanDetailExtras>(EMPTY, load);
}
