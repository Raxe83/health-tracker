import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';

import { unskipExercise } from '../exerciseActions';
import { cancelSession, getSessionDetail } from '../sessionRepository';
import { addSet, previousPerformance, removeSet, updateSet } from '../setRepository';
import type { PreviousPerformance, SetPatch, WorkoutDetail, WorkoutSet } from '../types';

/** Lädt eine Session samt Vorwerten. Satzänderungen werden sofort angezeigt und im Hintergrund gespeichert. */
export function useWorkout(id: number) {
  const db = useSQLiteContext();
  const [detail, setDetail] = useState<WorkoutDetail | null>(null);
  const [previous, setPrevious] = useState<Record<number, PreviousPerformance | null>>({});

  const reload = useCallback(async () => {
    const loaded = await getSessionDetail(db, id);
    setDetail(loaded);
    if (!loaded) return;
    // Vorwerte auch für Übungen nachladen, die erst während der Einheit dazukamen.
    const exerciseIds = [...new Set(loaded.sets.map((s) => s.exerciseId))];
    const entries = await Promise.all(
      exerciseIds.map(async (e) => [e, await previousPerformance(db, e, id)] as const),
    );
    setPrevious(Object.fromEntries(entries));
  }, [db, id]);

  useEffect(() => {
    let active = true;
    (async () => {
      const loaded = await getSessionDetail(db, id);
      if (!active || !loaded) return;
      setDetail(loaded);
      const exerciseIds = [...new Set(loaded.sets.map((s) => s.exerciseId))];
      const entries = await Promise.all(
        exerciseIds.map(async (e) => [e, await previousPerformance(db, e, id)] as const),
      );
      if (active) setPrevious(Object.fromEntries(entries));
    })();
    return () => {
      active = false;
    };
  }, [db, id]);

  const patchSet = useCallback(
    (setId: number, patch: SetPatch) => {
      setDetail((d) =>
        d && { ...d, sets: d.sets.map((s) => (s.id === setId ? { ...s, ...patch } : s)) },
      );
      updateSet(db, setId, patch);
    },
    [db],
  );

  const appendSet = useCallback(
    async (last: WorkoutSet) => {
      await addSet(db, last);
      await reload();
    },
    [db, reload],
  );

  const dropSet = useCallback(
    async (setId: number) => {
      await removeSet(db, setId);
      await reload();
    },
    [db, reload],
  );

  const discard = useCallback(() => cancelSession(db, id), [db, id]);

  const unskip = useCallback(
    async (itemOrder: number) => {
      await unskipExercise(db, id, itemOrder);
      await reload();
    },
    [db, id, reload],
  );

  return { detail, previous, reload, patchSet, appendSet, dropSet, discard, unskip };
}
