import type { SQLiteDatabase } from 'expo-sqlite';

import { dayKey, shiftDay } from '@/features/nutrition/format';
import type { BodyKind, ExerciseOption, Measurement, ProgressPoint } from './types';

type MeasurementRow = { id: number; day: string; kind: BodyKind; value: number };

const toMeasurement = (r: MeasurementRow): Measurement => ({ id: r.id, day: r.day, kind: r.kind, value: r.value });

export async function addMeasurement(db: SQLiteDatabase, kind: BodyKind, value: number, day: string = dayKey()) {
  await db.runAsync('INSERT INTO body_measurement (day, kind, value) VALUES (?, ?, ?)', [day, kind, value]);
}

export async function deleteMeasurement(db: SQLiteDatabase, id: number) {
  await db.runAsync('DELETE FROM body_measurement WHERE id = ?', [id]);
}

/** Messungen der letzten n Tage, älteste zuerst. */
export async function listMeasurements(db: SQLiteDatabase, kind: BodyKind, days: number): Promise<Measurement[]> {
  const since = shiftDay(dayKey(), -days);
  const rows = await db.getAllAsync<MeasurementRow>(
    'SELECT id, day, kind, value FROM body_measurement WHERE kind = ? AND day >= ? ORDER BY day, id',
    [kind, since],
  );
  return rows.map(toMeasurement);
}

export async function latestMeasurement(db: SQLiteDatabase, kind: BodyKind): Promise<Measurement | null> {
  const row = await db.getFirstAsync<MeasurementRow>(
    'SELECT id, day, kind, value FROM body_measurement WHERE kind = ? ORDER BY day DESC, id DESC LIMIT 1',
    [kind],
  );
  return row ? toMeasurement(row) : null;
}

/** Beendete Einheiten seit einem Tag mit ihrem Gesamtvolumen (Gewicht mal Wiederholungen erledigter Sätze). */
export async function finishedSessions(db: SQLiteDatabase, sinceDay: string): Promise<{ day: string; volume: number }[]> {
  const rows = await db.getAllAsync<{ started_at: string; volume: number }>(
    `SELECT s.started_at AS started_at,
            COALESCE(SUM(CASE WHEN w.done = 1 THEN COALESCE(w.weight, 0) * w.reps ELSE 0 END), 0) AS volume
     FROM workout_session s LEFT JOIN workout_set w ON w.session_id = s.id
     WHERE s.ended_at IS NOT NULL AND s.started_at >= ?
     GROUP BY s.id`,
    [new Date(`${sinceDay}T00:00:00`).toISOString()],
  );
  return rows.map((r) => ({ day: dayKey(new Date(r.started_at)), volume: r.volume }));
}

/** Tage mit einer Mahlzeit seit einem Tag. */
export async function mealDays(db: SQLiteDatabase, sinceDay: string): Promise<string[]> {
  const rows = await db.getAllAsync<{ day: string }>('SELECT DISTINCT day FROM meal_entry WHERE day >= ?', [sinceDay]);
  return rows.map((r) => r.day);
}

export async function exercisesWithHistory(db: SQLiteDatabase): Promise<ExerciseOption[]> {
  return db.getAllAsync<ExerciseOption>(
    `SELECT w.exercise_id AS id, w.exercise_name AS name
     FROM workout_set w JOIN workout_session s ON s.id = w.session_id
     WHERE w.done = 1 AND s.ended_at IS NOT NULL
     GROUP BY w.exercise_id ORDER BY MAX(s.started_at) DESC`,
  );
}

/** Pro Einheit das beste Gewicht, ohne Gewicht die Summe der Wiederholungen. */
export async function exerciseProgress(db: SQLiteDatabase, exerciseId: number): Promise<{ points: ProgressPoint[]; unit: string }> {
  const rows = await db.getAllAsync<{ started_at: string; top_weight: number | null; reps: number }>(
    `SELECT s.started_at AS started_at, MAX(w.weight) AS top_weight, SUM(w.reps) AS reps
     FROM workout_set w JOIN workout_session s ON s.id = w.session_id
     WHERE w.exercise_id = ? AND w.done = 1 AND s.ended_at IS NOT NULL
     GROUP BY s.id ORDER BY s.started_at`,
    [exerciseId],
  );
  const useWeight = rows.some((r) => (r.top_weight ?? 0) > 0);
  return {
    unit: useWeight ? 'kg' : 'Wdh',
    points: rows.map((r) => ({ day: dayKey(new Date(r.started_at)), value: useWeight ? (r.top_weight ?? 0) : r.reps })),
  };
}
