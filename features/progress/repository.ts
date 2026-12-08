import type { SQLiteDatabase } from 'expo-sqlite';

import type { MuscleRow, SetRecordRow } from './logic';

/** Erledigte Sätze je Übung seit einem Zeitpunkt, auch aus dem laufenden Training, mit den Muskeln der Übung. */
export async function trainedMuscles(db: SQLiteDatabase, sinceIso: string): Promise<MuscleRow[]> {
  return db.getAllAsync<MuscleRow>(
    `SELECT e.primary_muscles AS primary_muscles, e.secondary_muscles AS secondary_muscles, COUNT(*) AS sets
     FROM workout_set w
     JOIN workout_session s ON s.id = w.session_id
     JOIN exercise e ON e.id = w.exercise_id
     WHERE w.done = 1 AND s.started_at >= ?
     GROUP BY w.exercise_id`,
    [sinceIso],
  );
}

/** Beendete Einheiten seit einem Zeitpunkt, in denen kein einziger Satz abgehakt ist. */
export async function sessionsWithoutSets(db: SQLiteDatabase, sinceIso: string): Promise<number> {
  const row = await db.getFirstAsync<{ n: number }>(
    `SELECT COUNT(*) AS n FROM workout_session s
     WHERE s.ended_at IS NOT NULL AND s.started_at >= ?
       AND NOT EXISTS (SELECT 1 FROM workout_set w WHERE w.session_id = s.id AND w.done = 1)`,
    [sinceIso],
  );
  return row?.n ?? 0;
}

/** Alle erledigten Sätze mit Gewicht, für die Rekord-Erkennung (braucht die komplette Vorgeschichte). */
export async function weightedSets(db: SQLiteDatabase): Promise<SetRecordRow[]> {
  return db.getAllAsync<SetRecordRow>(
    `SELECT s.started_at AS started_at, w.exercise_id AS exercise_id, w.exercise_name AS exercise_name, w.weight AS weight
     FROM workout_set w JOIN workout_session s ON s.id = w.session_id
     WHERE w.done = 1 AND s.ended_at IS NOT NULL AND w.weight IS NOT NULL AND w.weight > 0
     ORDER BY s.started_at`,
  );
}
