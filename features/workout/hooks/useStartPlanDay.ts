import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Alert } from 'react-native';

import { getActiveSession, startSession } from '../sessionRepository';

/** Startet einen Plan-Tag als Training. Läuft schon eine Einheit, wird stattdessen die Fortsetzung angeboten. */
export function useStartPlanDay() {
  const db = useSQLiteContext();
  const router = useRouter();

  return async (dayId: number) => {
    const active = await getActiveSession(db);
    if (active) {
      Alert.alert('Es läuft schon ein Training', active.name, [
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
