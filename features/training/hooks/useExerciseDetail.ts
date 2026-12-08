import { useSQLiteContext } from 'expo-sqlite';
import { useCallback } from 'react';

import { useFocusLoad } from '@/hooks/useFocusLoad';
import { listPinnedNotes, type ExerciseNote } from '@/features/workout/noteRepository';
import { EMPTY_HISTORY, exerciseHistory, type ExerciseHistory } from '../exerciseHistory';
import { getExercise } from '../exerciseRepository';
import type { Exercise } from '../types';

type Detail = { exercise: Exercise | null; history: ExerciseHistory; pinned: ExerciseNote[]; loaded: boolean };
const EMPTY: Detail = { exercise: null, history: EMPTY_HISTORY, pinned: [], loaded: false };

/** Übung, Trainingsverlauf und angeheftete Notizen für die Detailansicht. */
export function useExerciseDetail(id: number): Detail {
  const db = useSQLiteContext();
  const load = useCallback(async (): Promise<Detail> => {
    const [exercise, history, pinned] = await Promise.all([
      getExercise(db, id),
      exerciseHistory(db, id),
      listPinnedNotes(db, id),
    ]);
    return { exercise, history, pinned, loaded: true };
  }, [db, id]);
  return useFocusLoad<Detail>(EMPTY, load);
}
