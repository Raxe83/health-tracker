import type { SQLiteDatabase } from 'expo-sqlite';

import type { ExerciseMode, PlanItemTargets } from '@/features/training/types';
import { groupSets } from './evaluate';
import type { WorkoutDetail } from './types';

export const FREE_SESSION_NAME = 'Freies Training';

type ExerciseRef = { id: number; name: string; mode: ExerciseMode };

/** Startet eine Einheit ohne Plan. Übungen kommen danach einzeln dazu. */
export async function startFreeSession(db: SQLiteDatabase): Promise<number> {
  const created = await db.runAsync(
    'INSERT INTO workout_session (plan_id, name, started_at) VALUES (NULL, ?, ?)',
    [FREE_SESSION_NAME, new Date().toISOString()],
  );
  return created.lastInsertRowId;
}

/** Legt die vorbefüllten Sätze einer Übung an einer Position an. Ohne eigene Transaktion, der Aufrufer sorgt dafür. */
export async function insertExerciseSets(
  db: SQLiteDatabase,
  sessionId: number,
  order: number,
  exercise: ExerciseRef,
  targets: PlanItemTargets,
): Promise<void> {
  for (let i = 0; i < targets.sets; i++) {
    await db.runAsync(
      `INSERT INTO workout_set
         (session_id, plan_exercise_id, exercise_id, exercise_name, mode, item_order, set_index,
          target_reps, target_weight, reps, weight, rest_sec)
       VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        sessionId, exercise.id, exercise.name, exercise.mode, order, i,
        targets.reps, targets.weight, targets.reps, targets.weight, targets.restSec,
      ],
    );
  }
}

/** Hängt eine Übung mit ihren Zielwerten ans Ende der Einheit, die Sätze sind vorbefüllt. */
export async function addExerciseToSession(
  db: SQLiteDatabase,
  sessionId: number,
  exercise: ExerciseRef,
  targets: PlanItemTargets,
  /** Stelle in der Einheit, 0 = ganz vorne. Ohne Angabe oder hinter der letzten Übung kommt sie ans Ende. */
  position?: number,
): Promise<void> {
  const rows = await db.getAllAsync<{ item_order: number }>(
    'SELECT DISTINCT item_order FROM workout_set WHERE session_id = ? ORDER BY item_order',
    [sessionId],
  );
  const orders = rows.map((r) => r.item_order);
  const end = (orders.at(-1) ?? -1) + 1;
  const order = position !== undefined && position < orders.length ? orders[Math.max(0, position)] : end;
  await db.withTransactionAsync(async () => {
    // Platz schaffen: alles ab der Zielstelle rutscht eine Position nach hinten.
    if (order < end) {
      await db.runAsync('UPDATE workout_set SET item_order = item_order + 1 WHERE session_id = ? AND item_order >= ?', [sessionId, order]);
    }
    await insertExerciseSets(db, sessionId, order, exercise, targets);
  });
}

/**
 * Speichert die Einheit dauerhaft als Plan mit einem Tag. Sätze, Wiederholungen und Gewicht
 * kommen aus den tatsächlich eingetragenen Werten. Übersprungene Übungen werden nicht übernommen.
 * Die Einheit wird danach mit dem Plan verknüpft.
 */
export async function savePlanFromSession(db: SQLiteDatabase, detail: WorkoutDetail, name: string): Promise<number> {
  const groups = groupSets(detail.sets.filter((s) => !s.skipped));
  let planId = 0;
  await db.withTransactionAsync(async () => {
    const plan = await db.runAsync('INSERT INTO plan (name, is_rehab, note) VALUES (?, 0, NULL)', [name]);
    planId = plan.lastInsertRowId;
    const day = await db.runAsync('INSERT INTO plan_day (plan_id, name, sort_order) VALUES (?, ?, 0)', [planId, 'Tag 1']);
    for (const [order, group] of groups.entries()) {
      const first = group.sets[0];
      const weights = group.sets.map((s) => s.weight).filter((w): w is number => w !== null);
      await db.runAsync(
        `INSERT INTO plan_exercise (day_id, exercise_id, sort_order, sets, reps, weight, rest_sec)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          day.lastInsertRowId, group.exerciseId, order, group.sets.length, first.reps,
          first.mode === 'weight_reps' && weights.length > 0 ? Math.max(...weights) : null,
          first.restSec,
        ],
      );
    }
    await db.runAsync('UPDATE workout_session SET plan_id = ? WHERE id = ?', [planId, detail.session.id]);
  });
  return planId;
}
