import { useSQLiteContext } from 'expo-sqlite';
import { useCallback } from 'react';

import { DEFAULT_GOAL } from '@/features/nutrition/constants';
import { dayKey, shiftDay, sumMacros } from '@/features/nutrition/format';
import { getGoal } from '@/features/nutrition/goalRepository';
import { listMealsForDay } from '@/features/nutrition/mealRepository';
import { currentStreak } from '@/features/stats/logic';
import { finishedSessions, latestMeasurement, mealDays } from '@/features/stats/repository';
import type { Measurement } from '@/features/stats/types';
import { getActiveSession } from '@/features/workout/sessionRepository';
import type { WorkoutSession } from '@/features/workout/types';
import type { Macros } from '@/features/nutrition/types';
import { useFocusLoad } from '@/hooks/useFocusLoad';

const STREAK_LOOKBACK_DAYS = 120;

export type DashboardData = {
  eaten: Macros;
  goal: Macros;
  goalSet: boolean;
  streak: number;
  weight: Measurement | null;
  active: WorkoutSession | null;
};

const EMPTY: DashboardData = {
  eaten: { kcal: 0, protein: 0, carbs: 0, fat: 0 },
  goal: DEFAULT_GOAL,
  goalSet: false,
  streak: 0,
  weight: null,
  active: null,
};

/** Alle Kennzahlen für den Heute-Screen. Aktive Tage sind Tage mit Mahlzeit oder beendetem Training. */
export function useDashboard(): DashboardData {
  const db = useSQLiteContext();
  const load = useCallback(async (): Promise<DashboardData> => {
    const today = dayKey();
    const since = shiftDay(today, -STREAK_LOOKBACK_DAYS);
    const [meals, stored, sessions, days, weight, active] = await Promise.all([
      listMealsForDay(db, today),
      getGoal(db),
      finishedSessions(db, since),
      mealDays(db, since),
      latestMeasurement(db, 'weight'),
      getActiveSession(db),
    ]);
    return {
      eaten: sumMacros(meals),
      goal: stored.goal,
      goalSet: stored.isSet,
      streak: currentStreak(new Set([...days, ...sessions.map((s) => s.day)]), today),
      weight,
      active,
    };
  }, [db]);
  return useFocusLoad<DashboardData>(EMPTY, load);
}
