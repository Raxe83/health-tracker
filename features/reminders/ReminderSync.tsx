import { useSQLiteContext } from 'expo-sqlite';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { syncNotifications } from './notifications';

/** Hält die geplanten Benachrichtigungen aktuell, sobald die App startet oder wieder in den Vordergrund kommt. */
export function ReminderSync() {
  const db = useSQLiteContext();
  useEffect(() => {
    syncNotifications(db);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') syncNotifications(db);
    });
    return () => subscription.remove();
  }, [db]);
  return null;
}
