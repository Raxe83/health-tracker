import type { SQLiteDatabase } from 'expo-sqlite';

import { listDayItems } from '@/features/training/planRepository';
import { insertLog, listTypes } from '@/features/symptoms/repository';
import { mapSet, type SetRow } from './setRepository';
import type { WorkoutDetail, WorkoutSession } from './types';

type SessionRow = {
  id: number;
  plan_id: number | null;
  name: string;
  started_at: string;
  ended_at: string | null;
  feeling: number | null;
  note: string | null;
};

const SESSION_SELECT =
  'SELECT id, plan_id, name, started_at, ended_at, feeling, note FROM workout_session';

const mapSession = (r: SessionRow): WorkoutSession => ({
  id: r.id,
  planId: r.plan_id,
  name: r.name,
  startedAt: r.started_at,
  endedAt: r.ended_at,
  feeling: r.feeling,
  note: r.note,
});

/** Legt eine Session aus einem Plan-Tag an. Alle Sätze sind mit den Planwerten vorbefüllt. */
export async function startSession(db: SQLiteDatabase, dayId: number): Promise<number | null> {
  const day = await db.getFirstAsync<{ name: string; plan_id: number; plan_name: string }>(
    `SELECT d.name, p.id AS plan_id, p.name AS plan_name
     FROM plan_day d JOIN plan p ON p.id = d.plan_id WHERE d.id = ?`,
    [dayId],
  );
  if (!day) return null;
  const items = await listDayItems(db, dayId);
  if (items.length === 0) return null;

  let sessionId = 0;
  await db.withTransactionAsync(async () => {
    const created = await db.runAsync(
      'INSERT INTO workout_session (plan_id, name, started_at, plan_day_id) VALUES (?, ?, ?, ?)',
      [day.plan_id, `${day.plan_name} · ${day.name}`, new Date().toISOString(), dayId],
    );
    sessionId = created.lastInsertRowId;
    for (const [order, item] of items.entries()) {
      for (let i = 0; i < item.sets; i++) {
        await db.runAsync(
          `INSERT INTO workout_set
             (session_id, plan_exercise_id, exercise_id, exercise_name, mode, item_order, set_index,
              target_reps, target_weight, reps, weight, rest_sec)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            sessionId, item.id, item.exerciseId, item.exerciseName, item.mode, order, i,
            item.reps, item.weight, item.reps, item.weight, item.restSec,
          ],
        );
      }
    }
  });
  return sessionId;
}

export async function getActiveSession(db: SQLiteDatabase): Promise<WorkoutSession | null> {
  const row = await db.getFirstAsync<SessionRow>(
    `${SESSION_SELECT} WHERE ended_at IS NULL ORDER BY id DESC LIMIT 1`,
  );
  return row ? mapSession(row) : null;
}

/** Schwerstes Gewicht je Übung aus der jeweils letzten beendeten Einheit. */
export async function lastWeights(db: SQLiteDatabase): Promise<Map<number, number>> {
  const rows = await db.getAllAsync<{ exercise_id: number; weight: number }>(
    `SELECT s.exercise_id, s.weight FROM workout_set s JOIN workout_session w ON w.id = s.session_id
     WHERE s.done = 1 AND s.weight > 0 AND w.ended_at IS NOT NULL
     ORDER BY w.ended_at, s.weight`,
  );
  // Spätere Zeilen überschreiben frühere, übrig bleibt die letzte Einheit.
  return new Map(rows.map((r) => [r.exercise_id, r.weight]));
}

/** Letzte beendete Session je Plan-Tag, als Map von plan_day_id auf ISO-Zeit. */
export async function lastSessionsByDay(db: SQLiteDatabase, planId: number): Promise<Map<number, string>> {
  const rows = await db.getAllAsync<{ plan_day_id: number; ended_at: string }>(
    `SELECT plan_day_id, MAX(ended_at) AS ended_at
     FROM workout_session
     WHERE plan_id = ? AND ended_at IS NOT NULL AND plan_day_id IS NOT NULL
     GROUP BY plan_day_id`,
    [planId],
  );
  return new Map(rows.map((r) => [r.plan_day_id, r.ended_at]));
}

/** Letzte beendete Session des Plans insgesamt. */
export async function lastSessionForPlan(db: SQLiteDatabase, planId: number): Promise<string | null> {
  const row = await db.getFirstAsync<{ ended_at: string | null }>(
    'SELECT MAX(ended_at) AS ended_at FROM workout_session WHERE plan_id = ? AND ended_at IS NOT NULL',
    [planId],
  );
  return row?.ended_at ?? null;
}

export async function listRecentSessions(db: SQLiteDatabase, limit = 5): Promise<WorkoutSession[]> {
  const rows = await db.getAllAsync<SessionRow>(
    `${SESSION_SELECT} WHERE ended_at IS NOT NULL ORDER BY id DESC LIMIT ?`,
    [limit],
  );
  return rows.map(mapSession);
}

export async function getSessionDetail(db: SQLiteDatabase, id: number): Promise<WorkoutDetail | null> {
  const session = await db.getFirstAsync<SessionRow>(`${SESSION_SELECT} WHERE id = ?`, [id]);
  if (!session) return null;
  const sets = await db.getAllAsync<SetRow>(
    'SELECT * FROM workout_set WHERE session_id = ? ORDER BY item_order, set_index',
    [id],
  );
  return { session: mapSession(session), sets: sets.map(mapSet) };
}

export async function cancelSession(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM workout_set WHERE session_id = ?', [id]);
  // Temporäre Notizen gehören nur zu dieser Einheit, angeheftete bleiben erhalten.
  await db.runAsync('DELETE FROM exercise_note WHERE session_id = ? AND pinned = 0', [id]);
  await db.runAsync('DELETE FROM workout_session WHERE id = ?', [id]);
}

/**
 * Schließt die Session ab. Gab es Schmerz in erledigten Sätzen, wird automatisch ein
 * Symptom-Eintrag angelegt, und zwar beim ersten Symptom mit Gelenk-Details (z. B. Knie).
 * Rückgabe: Name dieses Symptoms oder null, wenn nichts geloggt wurde.
 */
export async function finishSession(
  db: SQLiteDatabase,
  detail: WorkoutDetail,
  input: { feeling: number | null; note: string | null },
): Promise<string | null> {
  const now = new Date().toISOString();
  await db.runAsync('UPDATE workout_session SET ended_at = ?, feeling = ?, note = ? WHERE id = ?', [
    now,
    input.feeling,
    input.note,
    detail.session.id,
  ]);

  // Auch Übungen, die wegen Schmerz übersprungen wurden, kommen ins Symptom-Log.
  const painful = detail.sets.filter((s) => (s.done || s.skipped) && s.pain > 0);
  if (painful.length === 0) return null;
  const type = (await listTypes(db)).find((t) => t.jointDetails);
  if (!type) return null;

  const names = [...new Set(painful.map((s) => (s.done ? s.exerciseName : `${s.exerciseName} (übersprungen)`)))].join(', ');
  await insertLog(db, {
    typeId: type.id,
    loggedAt: now,
    severity: Math.max(...painful.map((s) => s.pain)),
    side: null,
    triggers: ['Training'],
    medication: null,
    kneeDetails: null,
    note: `Beim Training: ${names}`,
  });
  return type.name;
}
