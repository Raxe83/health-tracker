import type { SQLiteDatabase } from 'expo-sqlite';

import { DEFAULT_REST_SEC, DEFAULT_TARGETS } from './constants';
import { parseMuscles } from './muscles';
import type {
  Exercise,
  ExerciseMode,
  Plan,
  PlanDay,
  PlanItem,
  PlanItemTargets,
  PlanSummary,
  PlanTree,
} from './types';

type PlanRow = { id: number; name: string; is_rehab: number; note: string | null };
type SummaryRow = PlanRow & { day_count: number; exercise_count: number };
type DayRow = { id: number; plan_id: number; name: string; sort_order: number };
type ItemRow = {
  id: number;
  day_id: number;
  exercise_id: number;
  exercise_name: string;
  mode: string;
  sort_order: number;
  sets: number;
  reps: number;
  weight: number | null;
  rest_sec: number;
};

const mapPlan = (r: PlanRow): Plan => ({ id: r.id, name: r.name, isRehab: r.is_rehab === 1, note: r.note });

const ITEM_SELECT = `
  SELECT pe.id, pe.day_id, pe.exercise_id, e.name AS exercise_name, e.mode, pe.sort_order,
         pe.sets, pe.reps, pe.weight, pe.rest_sec
  FROM plan_exercise pe JOIN exercise e ON e.id = pe.exercise_id
`;

const mapItem = (r: ItemRow): PlanItem => ({
  id: r.id,
  dayId: r.day_id,
  exerciseId: r.exercise_id,
  exerciseName: r.exercise_name,
  mode: r.mode as ExerciseMode,
  sortOrder: r.sort_order,
  sets: r.sets,
  reps: r.reps,
  weight: r.weight,
  restSec: r.rest_sec,
});

export async function listPlans(db: SQLiteDatabase): Promise<PlanSummary[]> {
  const rows = await db.getAllAsync<SummaryRow>(
    `SELECT p.id, p.name, p.is_rehab, p.note,
       (SELECT COUNT(*) FROM plan_day d WHERE d.plan_id = p.id) AS day_count,
       (SELECT COUNT(*) FROM plan_exercise pe JOIN plan_day d ON d.id = pe.day_id
         WHERE d.plan_id = p.id) AS exercise_count
     FROM plan p WHERE p.is_active = 1 ORDER BY p.id DESC`,
  );
  const muscles = await db.getAllAsync<{ plan_id: number; primary_muscles: string; secondary_muscles: string }>(
    `SELECT d.plan_id, e.primary_muscles, e.secondary_muscles
     FROM plan_exercise pe
     JOIN plan_day d ON d.id = pe.day_id
     JOIN plan p ON p.id = d.plan_id
     JOIN exercise e ON e.id = pe.exercise_id
     WHERE p.is_active = 1`,
  );
  return rows.map((r) => {
    const own = muscles.filter((m) => m.plan_id === r.id);
    return {
      ...mapPlan(r),
      dayCount: r.day_count,
      exerciseCount: r.exercise_count,
      primaryMuscles: [...new Set(own.flatMap((m) => parseMuscles(m.primary_muscles)))],
      secondaryMuscles: [...new Set(own.flatMap((m) => parseMuscles(m.secondary_muscles)))],
    };
  });
}

export async function getPlanTree(db: SQLiteDatabase, planId: number): Promise<PlanTree | null> {
  const plan = await db.getFirstAsync<PlanRow>(
    'SELECT id, name, is_rehab, note FROM plan WHERE id = ?',
    [planId],
  );
  if (!plan) return null;
  const days = await db.getAllAsync<DayRow>(
    'SELECT id, plan_id, name, sort_order FROM plan_day WHERE plan_id = ? ORDER BY sort_order, id',
    [planId],
  );
  const items = await db.getAllAsync<ItemRow>(
    `${ITEM_SELECT} JOIN plan_day d ON d.id = pe.day_id WHERE d.plan_id = ?
     ORDER BY pe.sort_order, pe.id`,
    [planId],
  );
  const mappedItems = items.map(mapItem);
  const mappedDays: PlanDay[] = days.map((d) => ({
    id: d.id,
    planId: d.plan_id,
    name: d.name,
    sortOrder: d.sort_order,
    items: mappedItems.filter((i) => i.dayId === d.id),
  }));
  return { plan: mapPlan(plan), days: mappedDays };
}

export async function createPlan(
  db: SQLiteDatabase,
  input: { name: string; isRehab: boolean; note: string | null },
): Promise<number> {
  const result = await db.runAsync('INSERT INTO plan (name, is_rehab, note) VALUES (?, ?, ?)', [
    input.name,
    input.isRehab ? 1 : 0,
    input.note,
  ]);
  await db.runAsync('INSERT INTO plan_day (plan_id, name, sort_order) VALUES (?, ?, 0)', [
    result.lastInsertRowId,
    'Tag 1',
  ]);
  return result.lastInsertRowId;
}

export async function getPlan(db: SQLiteDatabase, id: number): Promise<Plan | null> {
  const row = await db.getFirstAsync<PlanRow>(
    'SELECT id, name, is_rehab, note FROM plan WHERE id = ?',
    [id],
  );
  return row ? mapPlan(row) : null;
}

export async function updatePlan(
  db: SQLiteDatabase,
  id: number,
  input: { name: string; isRehab: boolean; note: string | null },
): Promise<void> {
  await db.runAsync('UPDATE plan SET name = ?, is_rehab = ?, note = ? WHERE id = ?', [
    input.name,
    input.isRehab ? 1 : 0,
    input.note,
    id,
  ]);
}

export async function archivePlan(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('UPDATE plan SET is_active = 0 WHERE id = ?', [id]);
}

export async function duplicatePlan(db: SQLiteDatabase, planId: number): Promise<number | null> {
  const tree = await getPlanTree(db, planId);
  if (!tree) return null;
  let newId = 0;
  await db.withTransactionAsync(async () => {
    const created = await db.runAsync('INSERT INTO plan (name, is_rehab, note) VALUES (?, ?, ?)', [
      `${tree.plan.name} (Kopie)`,
      tree.plan.isRehab ? 1 : 0,
      tree.plan.note,
    ]);
    newId = created.lastInsertRowId;
    for (const day of tree.days) {
      const d = await db.runAsync(
        'INSERT INTO plan_day (plan_id, name, sort_order) VALUES (?, ?, ?)',
        [newId, day.name, day.sortOrder],
      );
      for (const item of day.items) {
        await db.runAsync(
          `INSERT INTO plan_exercise (day_id, exercise_id, sort_order, sets, reps, weight, rest_sec)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [d.lastInsertRowId, item.exerciseId, item.sortOrder, item.sets, item.reps, item.weight, item.restSec],
        );
      }
    }
  });
  return newId;
}

export async function addDay(db: SQLiteDatabase, planId: number): Promise<void> {
  const next = await db.getFirstAsync<{ n: number }>(
    'SELECT COALESCE(MAX(sort_order), -1) + 1 AS n FROM plan_day WHERE plan_id = ?',
    [planId],
  );
  const order = next?.n ?? 0;
  await db.runAsync('INSERT INTO plan_day (plan_id, name, sort_order) VALUES (?, ?, ?)', [
    planId,
    `Tag ${order + 1}`,
    order,
  ]);
}

export async function renameDay(db: SQLiteDatabase, dayId: number, name: string): Promise<void> {
  await db.runAsync('UPDATE plan_day SET name = ? WHERE id = ?', [name, dayId]);
}

export async function deleteDay(db: SQLiteDatabase, dayId: number): Promise<void> {
  await db.runAsync('DELETE FROM plan_exercise WHERE day_id = ?', [dayId]);
  await db.runAsync('DELETE FROM plan_day WHERE id = ?', [dayId]);
}

export async function addPlanItem(
  db: SQLiteDatabase,
  dayId: number,
  exercise: Pick<Exercise, 'id' | 'mode'>,
): Promise<void> {
  const next = await db.getFirstAsync<{ n: number }>(
    'SELECT COALESCE(MAX(sort_order), -1) + 1 AS n FROM plan_exercise WHERE day_id = ?',
    [dayId],
  );
  const defaults = DEFAULT_TARGETS[exercise.mode];
  await db.runAsync(
    `INSERT INTO plan_exercise (day_id, exercise_id, sort_order, sets, reps, rest_sec)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [dayId, exercise.id, next?.n ?? 0, defaults.sets, defaults.reps, DEFAULT_REST_SEC],
  );
}

export async function listDayItems(db: SQLiteDatabase, dayId: number): Promise<PlanItem[]> {
  const rows = await db.getAllAsync<ItemRow>(
    `${ITEM_SELECT} WHERE pe.day_id = ? ORDER BY pe.sort_order, pe.id`,
    [dayId],
  );
  return rows.map(mapItem);
}

export async function getPlanItem(db: SQLiteDatabase, id: number): Promise<PlanItem | null> {
  const row = await db.getFirstAsync<ItemRow>(`${ITEM_SELECT} WHERE pe.id = ?`, [id]);
  return row ? mapItem(row) : null;
}

export async function updatePlanItem(
  db: SQLiteDatabase,
  id: number,
  t: PlanItemTargets,
): Promise<void> {
  await db.runAsync('UPDATE plan_exercise SET sets = ?, reps = ?, weight = ?, rest_sec = ? WHERE id = ?', [
    t.sets,
    t.reps,
    t.weight,
    t.restSec,
    id,
  ]);
}

export async function deletePlanItem(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM plan_exercise WHERE id = ?', [id]);
}

/** Tauscht die Position mit dem Nachbarn (-1 nach oben, 1 nach unten) und normalisiert die Reihenfolge. */
export async function moveItem(db: SQLiteDatabase, itemId: number, direction: -1 | 1): Promise<void> {
  const item = await db.getFirstAsync<{ day_id: number }>(
    'SELECT day_id FROM plan_exercise WHERE id = ?',
    [itemId],
  );
  if (!item) return;
  const rows = await db.getAllAsync<{ id: number }>(
    'SELECT id FROM plan_exercise WHERE day_id = ? ORDER BY sort_order, id',
    [item.day_id],
  );
  const ids = rows.map((r) => r.id);
  const from = ids.indexOf(itemId);
  const to = from + direction;
  if (from < 0 || to < 0 || to >= ids.length) return;
  [ids[from], ids[to]] = [ids[to], ids[from]];
  await db.withTransactionAsync(async () => {
    for (let i = 0; i < ids.length; i++) {
      await db.runAsync('UPDATE plan_exercise SET sort_order = ? WHERE id = ?', [i, ids[i]]);
    }
  });
}

/** Legt einen Plan mit mehreren Tagen und Übungen in einem Schritt an, z. B. aus dem AI-Planer. */
export async function createPlanWithDays(
  db: SQLiteDatabase,
  input: { name: string; isRehab: boolean; note: string | null },
  days: { name: string; items: { exerciseId: number; sets: number; reps: number; restSec: number; weight: number | null }[] }[],
): Promise<number> {
  let planId = 0;
  await db.withExclusiveTransactionAsync(async (tx) => {
    const plan = await tx.runAsync('INSERT INTO plan (name, is_rehab, note) VALUES (?, ?, ?)', [
      input.name, input.isRehab ? 1 : 0, input.note,
    ]);
    planId = plan.lastInsertRowId;
    for (const [dayIndex, day] of days.entries()) {
      const d = await tx.runAsync('INSERT INTO plan_day (plan_id, name, sort_order) VALUES (?, ?, ?)', [
        planId, day.name, dayIndex,
      ]);
      for (const [index, item] of day.items.entries()) {
        await tx.runAsync(
          'INSERT INTO plan_exercise (day_id, exercise_id, sort_order, sets, reps, rest_sec, weight) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [d.lastInsertRowId, item.exerciseId, index, item.sets, item.reps, item.restSec, item.weight],
        );
      }
    }
  });
  return planId;
}
