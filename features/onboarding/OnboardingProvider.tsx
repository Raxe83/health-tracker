import { useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { getJsonSetting, setJsonSetting } from '@/features/settings/settingsRepository';

const KEY = 'onboarding_done';

type Ctx = {
  /** null solange noch geladen wird. */
  done: boolean | null;
  complete: () => Promise<void>;
  /** Einrichtung erneut durchlaufen, bestehende Daten bleiben erhalten. */
  restart: () => Promise<void>;
};

const OnboardingContext = createContext<Ctx>({ done: null, complete: async () => {}, restart: async () => {} });

/**
 * Wer schon Daten hat (z. B. aus einem Import oder von vor dem Onboarding), soll die Einrichtung
 * nicht sehen. Dann wird sie still als erledigt markiert.
 */
async function loadDone(db: SQLiteDatabase): Promise<boolean> {
  if (await getJsonSetting<boolean>(db, KEY)) return true;
  const used = await db.getFirstAsync<{ n: number }>(
    `SELECT (SELECT COUNT(*) FROM setting WHERE key IN ('profile', 'nutrition_goal'))
          + (SELECT COUNT(*) FROM workout_session)
          + (SELECT COUNT(*) FROM symptom_log) AS n`,
  );
  if ((used?.n ?? 0) > 0) {
    await setJsonSetting(db, KEY, true);
    return true;
  }
  return false;
}

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [done, setDone] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    loadDone(db)
      .catch(() => true)
      .then((value) => {
        if (active) setDone(value);
      });
    return () => {
      active = false;
    };
  }, [db]);

  const complete = useCallback(async () => {
    await setJsonSetting(db, KEY, true);
    setDone(true);
  }, [db]);

  const restart = useCallback(async () => {
    await setJsonSetting(db, KEY, false);
    setDone(false);
  }, [db]);

  const value = useMemo(() => ({ done, complete, restart }), [done, complete, restart]);
  return <OnboardingContext.Provider value={value}>{children}</OnboardingContext.Provider>;
}

export const useOnboarding = (): Ctx => useContext(OnboardingContext);
