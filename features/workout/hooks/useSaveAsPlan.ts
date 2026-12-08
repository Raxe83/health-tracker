import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';

import { savePlanFromSession } from '../freeSession';
import type { WorkoutDetail } from '../types';

const pad = (n: number) => String(n).padStart(2, '0');

function defaultName(startedAt: string): string {
  const d = new Date(startedAt);
  return `Freies Training ${pad(d.getDate())}.${pad(d.getMonth() + 1)}.`;
}

/** Speichert eine freie Einheit manuell als dauerhaften Plan. */
export function useSaveAsPlan(detail: WorkoutDetail | null) {
  const db = useSQLiteContext();
  const [name, setName] = useState('');
  const [savedPlanId, setSavedPlanId] = useState<number | null>(null);

  const startedAt = detail?.session.startedAt;
  const effectiveName = name.trim() || (startedAt ? defaultName(startedAt) : '');

  const save = async () => {
    if (!detail || !effectiveName) return;
    setSavedPlanId(await savePlanFromSession(db, detail, effectiveName));
  };

  return { name, setName, placeholder: startedAt ? defaultName(startedAt) : '', savedPlanId, save };
}
