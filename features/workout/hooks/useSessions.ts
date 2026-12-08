import { useSQLiteContext } from 'expo-sqlite';
import { useCallback } from 'react';

import { useFocusLoad } from '@/hooks/useFocusLoad';
import { getActiveSession, listRecentSessions } from '../sessionRepository';
import type { WorkoutSession } from '../types';

export function useActiveSession(): WorkoutSession | null {
  const db = useSQLiteContext();
  const load = useCallback(() => getActiveSession(db), [db]);
  return useFocusLoad<WorkoutSession | null>(null, load);
}

export function useRecentSessions(limit?: number): WorkoutSession[] {
  const db = useSQLiteContext();
  const load = useCallback(() => listRecentSessions(db, limit), [db, limit]);
  return useFocusLoad<WorkoutSession[]>([], load);
}
