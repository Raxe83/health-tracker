import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';

import { startFreeSession } from '../freeSession';
import { getActiveSession } from '../sessionRepository';

/** Startet ein freies Training und öffnet es. Läuft schon eine Einheit, wird sie fortgesetzt. */
export function useStartFree() {
  const db = useSQLiteContext();
  const router = useRouter();

  return async () => {
    const active = await getActiveSession(db);
    const id = active?.id ?? (await startFreeSession(db));
    router.push({ pathname: '/workout/[id]', params: { id: String(id) } });
  };
}
