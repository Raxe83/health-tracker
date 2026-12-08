import type { SQLiteDatabase } from 'expo-sqlite';

export type HistorySet = { setIndex: number; reps: number; weight: number | null };
export type HistoryEntry = { sessionId: number; name: string; day: string; sets: HistorySet[] };
export type ExerciseHistory = {
  entries: HistoryEntry[];
  workouts: number;
  bestWeight: number | null;
  bestReps: number | null;
};

export const EMPTY_HISTORY: ExerciseHistory = { entries: [], workouts: 0, bestWeight: null, bestReps: null };

type Row = {
  session_id: number;
  name: string;
  started_at: string;
  set_index: number;
  reps: number;
  weight: number | null;
};

/** Alle abgehakten Sätze der Übung aus beendeten Einheiten, neueste Einheit zuerst. */
export async function exerciseHistory(db: SQLiteDatabase, exerciseId: number): Promise<ExerciseHistory> {
  const rows = await db.getAllAsync<Row>(
    `SELECT s.id AS session_id, s.name, s.started_at, w.set_index, w.reps, w.weight
     FROM workout_set w JOIN workout_session s ON s.id = w.session_id
     WHERE w.exercise_id = ? AND w.done = 1 AND s.ended_at IS NOT NULL
     ORDER BY s.started_at DESC, w.set_index`,
    [exerciseId],
  );

  const entries: HistoryEntry[] = [];
  let bestWeight: number | null = null;
  let bestReps: number | null = null;
  for (const r of rows) {
    let entry = entries.at(-1);
    if (!entry || entry.sessionId !== r.session_id) {
      entry = { sessionId: r.session_id, name: r.name, day: r.started_at.slice(0, 10), sets: [] };
      entries.push(entry);
    }
    entry.sets.push({ setIndex: r.set_index, reps: r.reps, weight: r.weight });
    if (r.weight !== null && (bestWeight === null || r.weight > bestWeight)) bestWeight = r.weight;
    if (bestReps === null || r.reps > bestReps) bestReps = r.reps;
  }
  return { entries, workouts: entries.length, bestWeight, bestReps };
}
