import { useSQLiteContext } from 'expo-sqlite';
import { useCallback } from 'react';

import { useFocusLoad } from '@/hooks/useFocusLoad';
import { DEFAULT_GOAL } from '../constants';
import { listFoods } from '../foodRepository';
import { getGoal } from '../goalRepository';
import { listMealsForDay } from '../mealRepository';
import type { Food, Macros, MealEntry } from '../types';

type DayData = { meals: MealEntry[]; goal: Macros; goalSet: boolean };
const EMPTY_DAY: DayData = { meals: [], goal: DEFAULT_GOAL, goalSet: false };

/** Mahlzeiten eines Tages samt Tagesziel. Lädt bei jedem Fokus neu. */
export function useDayData(day: string): DayData {
  const db = useSQLiteContext();
  const load = useCallback(async (): Promise<DayData> => {
    const [meals, stored] = await Promise.all([listMealsForDay(db, day), getGoal(db)]);
    return { meals, goal: stored.goal, goalSet: stored.isSet };
  }, [db, day]);
  return useFocusLoad<DayData>(EMPTY_DAY, load);
}

export function useFoods(query: string): Food[] {
  const db = useSQLiteContext();
  const load = useCallback(() => listFoods(db, query), [db, query]);
  return useFocusLoad<Food[]>([], load);
}
