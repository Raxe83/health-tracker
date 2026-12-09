import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';

import { getActiveSession, startSession } from '../sessionRepository';
import { dialog } from '@/features/feedback/feedback';

/** Startet einen Plan-Tag als Training. Läuft schon eine Einheit, wird stattdessen die Fortsetzung angeboten. */
export function useStartPlanDay() {
  const db = useSQLiteContext();
  const router = useRouter();

  return async (dayId: number) => {
    const active = await getActiveSession(db);
    if (active) {
      dialog('Es läuft schon ein Training', active.name, [
        { text: 'Abbrechen', style: 'cancel' },
        {
          text: 'Fortsetzen',
          onPress: () => router.push({ pathname: '/workout/[id]', params: { id: String(active.id) } }),
        },
      ]);
      return;
    }
    const sessionId = await startSession(db, dayId);
    if (sessionId) router.push({ pathname: '/workout/[id]', params: { id: String(sessionId) } });
  };
}
