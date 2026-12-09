import type { SQLiteDatabase } from 'expo-sqlite';

import { EXPERIENCE, GOALS, PLACES, type ExperienceKey, type GoalKey, type PlaceKey } from '@/features/planner/aiPlanner';
import { getJsonSetting, setJsonSetting } from '@/features/settings/settingsRepository';

export type Gender = 'male' | 'female';

/** Trainingsvorlieben aus dem Onboarding. Der AI-Planer startet damit vorausgefüllt. */
export type TrainingPrefs = {
  goal: GoalKey;
  experience: ExperienceKey;
  place: PlaceKey;
  daysPerWeek: number;
  /** Körperstellen, auf die Rücksicht genommen werden soll, z. B. Knie. */
  limitations: string[];
};

export type Profile = {
  gender: Gender;
  name: string | null;
  birthYear: number | null;
  heightCm: number | null;
  training: TrainingPrefs | null;
};

export const DEFAULT_PROFILE: Profile = {
  gender: 'male',
  name: null,
  birthYear: null,
  heightCm: null,
  training: null,
};

const KEY = 'profile';

const oneOf = <T extends string>(value: unknown, options: readonly { key: T }[], fallback: T): T =>
  options.some((o) => o.key === value) ? (value as T) : fallback;

function parseTraining(raw: Partial<TrainingPrefs> | null | undefined): TrainingPrefs | null {
  if (!raw) return null;
  return {
    goal: oneOf(raw.goal, GOALS, 'muscle'),
    experience: oneOf(raw.experience, EXPERIENCE, 'beginner'),
    place: oneOf(raw.place, PLACES, 'gym'),
    daysPerWeek: Number.isFinite(raw.daysPerWeek) ? Math.min(7, Math.max(1, Number(raw.daysPerWeek))) : 3,
    limitations: Array.isArray(raw.limitations) ? raw.limitations.filter((l) => typeof l === 'string') : [],
  };
}

/** Profil holen. Fehlt noch eins, kommt das männliche Standardprofil zurück, damit die App weiter läuft. */
export async function getProfile(db: SQLiteDatabase): Promise<Profile> {
  const stored = await getJsonSetting<Partial<Profile>>(db, KEY);
  if (!stored) return DEFAULT_PROFILE;
  return {
    gender: stored.gender === 'female' ? 'female' : 'male',
    name: stored.name ?? null,
    birthYear: Number.isFinite(stored.birthYear) ? Number(stored.birthYear) : null,
    heightCm: Number.isFinite(stored.heightCm) ? Number(stored.heightCm) : null,
    training: parseTraining(stored.training),
  };
}

export async function saveProfile(db: SQLiteDatabase, profile: Profile): Promise<void> {
  await setJsonSetting(db, KEY, profile);
}
