import { useSQLiteContext } from 'expo-sqlite';
import { useCallback } from 'react';

import { useFocusLoad } from '@/hooks/useFocusLoad';
import { DEFAULT_PAIN_THRESHOLD, getPainThreshold } from './settingsRepository';

export function usePainThreshold(): number {
  const db = useSQLiteContext();
  const load = useCallback(() => getPainThreshold(db), [db]);
  return useFocusLoad<number>(DEFAULT_PAIN_THRESHOLD, load);
}
