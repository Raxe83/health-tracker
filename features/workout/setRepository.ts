import type { SQLiteDatabase } from 'expo-sqlite';

import type { ExerciseMode } from '@/features/training/types';
import type { PreviousPerformance, SetPatch, WorkoutSet } from './types';

export type SetRow = {
  id: number;
  session_id: number;
  plan_exercise_id: number | null;
  exercise_id: number;
  exercise_name: string;
  mode: string;
  item_order: number;
  set_index: number;
  target_reps: number;
  target_weight: number | null;
  reps: number;
  weight: number | null;
  rpe: number | null;
  pain: number;
  done: number;
  rest_sec: number;
  skipped: number;
  skip_reason: string | null;
};

export function mapSet(r: SetRow): WorkoutSet {
  return {
    id: r.id,
    sessionId: r.session_id,
    planExerciseId: r.plan_exercise_id,
    exerciseId: r.exercise_id,
    exerciseName: r.exercise_name,
    mode: r.mode as ExerciseMode,
    itemOrder: r.item_order,
    setIndex: r.set_index,
    targetReps: r.target_reps,
    targetWeight: r.target_weight,
    reps: r.reps,
    weight: r.weight,
    rpe: r.rpe,
    pain: r.pain,
    done: r.done === 1,
    restSec: r.rest_sec,
    skipped: r.skipped === 1,
    skipReason: r.skip_reason,
  };
}

const COLUMN: Record<keyof SetPatch, string> = {
  reps: 'reps',
  weight: 'weight',
  rpe: 'rpe',
  pain: 'pain',
  done: 'done',
};

export async function updateSet(db: SQLiteDatabase, id: number, patch: SetPatch): Promise<void> {
  const keys = Object.keys(patch) as (keyof SetPatch)[];
  if (keys.length === 0) return;
  const assignments = keys.map((k) => `${COLUMN[k]} = ?`).join(', ');
  const values = keys.map((k) => {
    const v = patch[k];
    return typeof v === 'boolean' ? (v ? 1 : 0) : (v ?? null);
  });
  await db.runAsync(`UPDATE workout_set SET ${assignments} WHERE id = ?`, [...values, id]);
}

/** Hängt einen weiteren Satz an, vorbefüllt mit den Werten des letzten Satzes. */
export async function addSet(db: SQLiteDatabase, last: WorkoutSet): Promise<void> {
  await db.runAsync(
    `INSERT INTO workout_set
       (session_id, plan_exercise_id, exercise_id, exercise_name, mode, item_order, set_index,
        target_reps, target_weight, reps, weight, rest_sec)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      last.sessionId, last.planExerciseId, last.exerciseId, last.exerciseName, last.mode,
      last.itemOrder, last.setIndex + 1, last.targetReps, last.targetWeight, last.reps,
      last.weight, last.restSec,
    ],
  );
}

/** Zählt alle offenen Sätze einer Einheit als erledigt. Übersprungene bleiben, wie sie sind. */
export async function markOpenSetsDone(db: SQLiteDatabase, sessionId: number): Promise<void> {
  await db.runAsync('UPDATE workout_set SET done = 1 WHERE session_id = ? AND done = 0 AND skipped = 0', [sessionId]);
}

export async function removeSet(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM workout_set WHERE id = ?', [id]);
}

/** Erledigte Sätze der letzten abgeschlossenen Einheit dieser Übung vor der aktuellen Session. */
export async function previousPerformance(
  db: SQLiteDatabase,
  exerciseId: number,
  sessionId: number,
): Promise<PreviousPerformance | null> {
  const last = await db.getFirstAsync<{ id: number }>(
    `SELECT s.id FROM workout_session s JOIN workout_set w ON w.session_id = s.id
     WHERE w.exercise_id = ? AND w.done = 1 AND s.ended_at IS NOT NULL AND s.id < ?
     ORDER BY s.id DESC LIMIT 1`,
    [exerciseId, sessionId],
  );
  if (!last) return null;
  const sets = await db.getAllAsync<{ reps: number; weight: number | null }>(
    'SELECT reps, weight FROM workout_set WHERE session_id = ? AND exercise_id = ? AND done = 1 ORDER BY set_index',
    [last.id, exerciseId],
  );
  const best = await db.getFirstAsync<{ best: number | null }>(
    `SELECT MAX(w.weight) AS best FROM workout_set w JOIN workout_session s ON s.id = w.session_id
     WHERE w.exercise_id = ? AND w.done = 1 AND s.ended_at IS NOT NULL AND s.id < ?`,
    [exerciseId, sessionId],
  );
  return { sets, bestWeight: best?.best ?? null };
}
