import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';

import { usePainThreshold } from '@/features/settings/usePainThreshold';
import { PAIN_REASON, skipExercise } from '../exerciseActions';
import { toast } from '@/features/feedback/feedback';

/** Übung überspringen: Grund wählen, bei Schmerz zusätzlich die Stärke. */
export function useSkipForm(sessionId: number, itemOrder: number) {
  const db = useSQLiteContext();
  const router = useRouter();
  const threshold = usePainThreshold();
  const [reason, setReason] = useState<string>(PAIN_REASON);
  const [pain, setPain] = useState<number | null>(null);

  const isPain = reason === PAIN_REASON;
  // Ohne eigene Eingabe gilt die Schmerz-Schwelle als Startwert.
  const painValue = pain ?? threshold;

  const save = async () => {
    await skipExercise(db, sessionId, itemOrder, reason, Math.min(10, Math.max(1, painValue)));
    toast.info('Übung übersprungen');
    router.back();
  };

  return { reason, setReason, isPain, pain: painValue, setPain, threshold, save };
}
