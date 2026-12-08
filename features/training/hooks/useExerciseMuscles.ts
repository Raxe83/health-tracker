import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import { getExercise } from '../exerciseRepository';
import type { MuscleKey } from '../muscles';

type Muscles = { primary: MuscleKey[]; secondary: MuscleKey[] };
const NONE: Muscles = { primary: [], secondary: [] };

/** Haupt- und Hilfsmuskeln einer Übung, z. B. für die kleine Körperansicht im Training. */
export function useExerciseMuscles(exerciseId: number): Muscles {
  const db = useSQLiteContext();
  const [muscles, setMuscles] = useState<Muscles>(NONE);

  useEffect(() => {
    let active = true;
    getExercise(db, exerciseId).then((e) => {
      if (active && e) setMuscles({ primary: e.primaryMuscles, secondary: e.secondaryMuscles });
    });
    return () => {
      active = false;
    };
  }, [db, exerciseId]);

  return muscles;
}
