import type { SQLiteDatabase } from 'expo-sqlite';

export type ScheduledDay = {
  weekday: number;
  kind: 'training' | 'rest';
  /** null bei Ruhetagen und bei Trainingstagen ohne festen Plan. */
  dayId: number | null;
  dayName: string | null;
  planName: string | null;
  exerciseCount: number;
};

export type ScheduleChoice = { kind: 'rest' } | { kind: 'training'; dayId: number | null };

export type PlanDayOption = { dayId: number; planName: string; dayName: string; exerciseCount: number };

type Row = {
  weekday: number;
  kind: ScheduledDay['kind'];
  day_id: number | null;
  day_name: string | null;
  plan_name: string | null;
  exercise_count: number;
};

/** Die festgelegten Tage der Woche. Tage archivierter Pläne zählen nicht mehr. */
export async function listSchedule(db: SQLiteDatabase): Promise<ScheduledDay[]> {
  const rows = await db.getAllAsync<Row>(
    `SELECT sc.weekday, sc.kind, sc.day_id, d.name AS day_name, p.name AS plan_name,
            (SELECT COUNT(*) FROM plan_exercise e WHERE e.day_id = d.id) AS exercise_count
     FROM schedule sc
     LEFT JOIN plan_day d ON d.id = sc.day_id
     LEFT JOIN plan p ON p.id = d.plan_id AND p.is_active = 1
     WHERE sc.day_id IS NULL OR p.id IS NOT NULL
     ORDER BY sc.weekday`,
  );
  return rows.map((r) => ({
    weekday: r.weekday,
    kind: r.kind,
    dayId: r.day_id,
    dayName: r.day_name,
    planName: r.plan_name,
    exerciseCount: r.exercise_count,
  }));
}

/** Legt fest, was an einem Wochentag dran ist. */
export async function setScheduled(db: SQLiteDatabase, weekday: number, choice: ScheduleChoice): Promise<void> {
  await db.runAsync(
    `INSERT INTO schedule (weekday, kind, day_id) VALUES (?, ?, ?)
     ON CONFLICT(weekday) DO UPDATE SET kind = excluded.kind, day_id = excluded.day_id`,
    [weekday, choice.kind, choice.kind === 'training' ? choice.dayId : null],
  );
}

export async function clearSchedule(db: SQLiteDatabase): Promise<void> {
  await db.runAsync('DELETE FROM schedule');
}

/** Alle Plan-Tage aktiver Pläne, aus denen ein Wochentag belegt werden kann. */
export async function listPlanDayOptions(db: SQLiteDatabase): Promise<PlanDayOption[]> {
  const rows = await db.getAllAsync<{ day_id: number; plan_name: string; day_name: string; n: number }>(
    `SELECT d.id AS day_id, p.name AS plan_name, d.name AS day_name,
            (SELECT COUNT(*) FROM plan_exercise e WHERE e.day_id = d.id) AS n
     FROM plan_day d JOIN plan p ON p.id = d.plan_id
     WHERE p.is_active = 1 ORDER BY p.name COLLATE NOCASE, d.sort_order, d.id`,
  );
  return rows.map((r) => ({ dayId: r.day_id, planName: r.plan_name, dayName: r.day_name, exerciseCount: r.n }));
}
