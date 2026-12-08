import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { AppState } from 'react-native';

import { dayKey } from '@/utils/date';
import { doneKey, isDueOn, type Reminder } from './logic';
import { syncNotifications } from './notifications';
import { listDone, listReminders, setDone } from './repository';

/** Heute fällige Erinnerungen mit Haken. Lädt auch neu, wenn die App an einem neuen Tag wieder geöffnet wird. */
export function useTodayReminders() {
  const db = useSQLiteContext();
  const [state, setState] = useState<{ day: string; total: number; due: Reminder[]; done: Set<string> }>({
    day: dayKey(new Date()), total: 0, due: [], done: new Set(),
  });

  const load = useCallback(async () => {
    const day = dayKey(new Date());
    const [all, done] = await Promise.all([listReminders(db), listDone(db, day)]);
    setState({ day, total: all.length, due: all.filter((r) => r.isActive && isDueOn(r, day)), done });
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      load();
      const subscription = AppState.addEventListener('change', (s) => {
        if (s === 'active') load();
      });
      return () => subscription.remove();
    }, [load]),
  );

  const isDone = (id: number) => state.done.has(doneKey(id, state.day));

  const toggle = async (id: number) => {
    await setDone(db, id, state.day, !isDone(id));
    await load();
    // Abgehaktes braucht keine Benachrichtigung mehr.
    syncNotifications(db);
  };

  return { total: state.total, due: state.due, isDone, toggle };
}
