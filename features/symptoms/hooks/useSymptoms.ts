import { useSQLiteContext } from 'expo-sqlite';
import { useCallback } from 'react';

import { useFocusLoad } from '@/hooks/useFocusLoad';
import { lastDays } from '@/utils/date';
import { dailyMax, listLogs, listTypes } from '../repository';
import type { DailyMax, SymptomLog, SymptomType } from '../types';

export function useSymptomTypes(): SymptomType[] {
  const db = useSQLiteContext();
  const load = useCallback(() => listTypes(db), [db]);
  return useFocusLoad<SymptomType[]>([], load);
}

export function useSymptomLogs(typeId?: number): SymptomLog[] {
  const db = useSQLiteContext();
  const load = useCallback(() => listLogs(db, { typeId }), [db, typeId]);
  return useFocusLoad<SymptomLog[]>([], load);
}

export function useDailyTrend(typeId: number | undefined, days: number): DailyMax[] {
  const db = useSQLiteContext();
  const load = useCallback(() => dailyMax(db, typeId, lastDays(days)), [db, typeId, days]);
  return useFocusLoad<DailyMax[]>([], load);
}

export type TypeTrend = { type: SymptomType; trend: DailyMax[] };

/** Verlauf je Symptom getrennt: Höchster Wert pro Tag für jedes aktive Symptom einzeln. */
export function useTrendByType(days: number): TypeTrend[] {
  const db = useSQLiteContext();
  const load = useCallback(async () => {
    const types = await listTypes(db);
    const range = lastDays(days);
    return Promise.all(types.map(async (type) => ({ type, trend: await dailyMax(db, type.id, range) })));
  }, [db, days]);
  return useFocusLoad<TypeTrend[]>([], load);
}
