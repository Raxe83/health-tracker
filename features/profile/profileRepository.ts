import type { SQLiteDatabase } from 'expo-sqlite';

import { getJsonSetting, setJsonSetting } from '@/features/settings/settingsRepository';

export type Gender = 'male' | 'female';

export type Profile = {
  gender: Gender;
  name: string | null;
  birthYear: number | null;
  heightCm: number | null;
};

export const DEFAULT_PROFILE: Profile = {
  gender: 'male',
  name: null,
  birthYear: null,
  heightCm: null,
};

const KEY = 'profile';

/** Profil holen. Fehlt noch eins, kommt das männliche Standardprofil zurück, damit die App weiter läuft. */
export async function getProfile(db: SQLiteDatabase): Promise<Profile> {
  const stored = await getJsonSetting<Partial<Profile>>(db, KEY);
  if (!stored) return DEFAULT_PROFILE;
  return {
    gender: stored.gender === 'female' ? 'female' : 'male',
    name: stored.name ?? null,
    birthYear: Number.isFinite(stored.birthYear) ? Number(stored.birthYear) : null,
    heightCm: Number.isFinite(stored.heightCm) ? Number(stored.heightCm) : null,
  };
}

export async function saveProfile(db: SQLiteDatabase, profile: Profile): Promise<void> {
  await setJsonSetting(db, KEY, profile);
}
