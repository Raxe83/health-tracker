import type { SQLiteDatabase } from 'expo-sqlite';

import { getJsonSetting, setJsonSetting } from '@/features/settings/settingsRepository';
import { DEFAULT_GOAL } from './constants';
import type { Macros, NutritionProfile } from './types';

const GOAL_KEY = 'nutrition_goal';
const PROFILE_KEY = 'nutrition_profile';

export type StoredGoal = { goal: Macros; isSet: boolean };

export async function getGoal(db: SQLiteDatabase): Promise<StoredGoal> {
  const stored = await getJsonSetting<Macros>(db, GOAL_KEY);
  return stored ? { goal: stored, isSet: true } : { goal: DEFAULT_GOAL, isSet: false };
}

export const saveGoal = (db: SQLiteDatabase, goal: Macros) => setJsonSetting(db, GOAL_KEY, goal);

export const getProfile = (db: SQLiteDatabase) => getJsonSetting<NutritionProfile>(db, PROFILE_KEY);

export const saveProfile = (db: SQLiteDatabase, profile: NutritionProfile) =>
  setJsonSetting(db, PROFILE_KEY, profile);
