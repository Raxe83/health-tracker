import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import { parseMuscles, type MuscleKey } from '../muscles';

type Entry = { primary: MuscleKey[]; secondary: MuscleKey[] };

/** Haupt- und Hilfsmuskeln mehrerer Übungen auf einmal, nach Übungs-ID. */
export function useExerciseMuscleMap(exerciseIds: number[]): Record<number, Entry> {
  const db = useSQLiteContext();
  const [map, setMap] = useState<Record<number, Entry>>({});
  const key = [...new Set(exerciseIds)].sort((a, b) => a - b).join(',');

  useEffect(() => {
    if (!key) return;
    let active = true;
    db.getAllAsync<{ id: number; primary_muscles: string; secondary_muscles: string }>(
      `SELECT id, primary_muscles, secondary_muscles FROM exercise WHERE id IN (${key})`,
    ).then((rows) => {
      if (!active) return;
      setMap(
        Object.fromEntries(
          rows.map((r) => [r.id, { primary: parseMuscles(r.primary_muscles), secondary: parseMuscles(r.secondary_muscles) }]),
        ),
      );
    });
    return () => {
      active = false;
    };
  }, [db, key]);

  return map;
}
