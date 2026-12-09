import type { Href } from 'expo-router';
import type { SQLiteDatabase } from 'expo-sqlite';

import { getApiKey } from '@/features/settings/apiKey';
import { getJsonSetting, setJsonSetting } from '@/features/settings/settingsRepository';

const HIDDEN_KEY = 'getting_started_hidden';

export type GettingStartedStep = { key: string; title: string; text: string; done: boolean; href: Href };
export type GettingStarted = { hidden: boolean; steps: GettingStartedStep[] };

export const EMPTY_GETTING_STARTED: GettingStarted = { hidden: true, steps: [] };

/** Die ersten Schritte nach dem Onboarding und ob sie schon erledigt sind. */
export async function loadGettingStarted(db: SQLiteDatabase): Promise<GettingStarted> {
  const [hidden, counts, key] = await Promise.all([
    getJsonSetting<boolean>(db, HIDDEN_KEY),
    db.getFirstAsync<{ plans: number; meals: number; sessions: number }>(
      `SELECT (SELECT COUNT(*) FROM plan WHERE is_active = 1) AS plans,
              (SELECT COUNT(*) FROM meal_entry) AS meals,
              (SELECT COUNT(*) FROM workout_session WHERE ended_at IS NOT NULL) AS sessions`,
    ),
    getApiKey(),
  ]);
  return {
    hidden: Boolean(hidden),
    steps: [
      { key: 'plan', title: 'Trainingsplan erstellen', text: 'Mit dem AI-Planer oder von Hand', done: (counts?.plans ?? 0) > 0, href: '/plan-form' },
      { key: 'session', title: 'Erstes Training absolvieren', text: 'Im Tab Training starten', done: (counts?.sessions ?? 0) > 0, href: '/training' },
      { key: 'meal', title: 'Erste Mahlzeit eintragen', text: 'Per Suche, Barcode oder Foto', done: (counts?.meals ?? 0) > 0, href: '/nutrition' },
      { key: 'ai', title: 'AI-Funktionen freischalten', text: 'API-Key in den Einstellungen', done: Boolean(key), href: '/settings' },
    ],
  };
}

/** Offene Schritte, oder 0 wenn ausgeblendet oder alles erledigt. */
export function openSteps({ hidden, steps }: GettingStarted): number {
  return hidden ? 0 : steps.filter((s) => !s.done).length;
}

export function hideGettingStarted(db: SQLiteDatabase): Promise<void> {
  return setJsonSetting(db, HIDDEN_KEY, true);
}
