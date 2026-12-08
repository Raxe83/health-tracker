import type { SQLiteDatabase } from 'expo-sqlite';

import type {
  DailyMax,
  KneeDetails,
  Side,
  SymptomLog,
  SymptomLogInput,
  SymptomType,
} from './types';

type LogRow = {
  id: number;
  type_id: number;
  type_key: string;
  type_name: string;
  logged_at: string;
  severity: number;
  side: string | null;
  triggers: string;
  medication: string | null;
  knee_details: string | null;
  note: string | null;
};

const LOG_SELECT = `
  SELECT l.id, l.type_id, t.key AS type_key, t.name AS type_name, l.logged_at,
         l.severity, l.side, l.triggers, l.medication, l.knee_details, l.note
  FROM symptom_log l JOIN symptom_type t ON t.id = l.type_id
`;

function mapLog(row: LogRow): SymptomLog {
  return {
    id: row.id,
    typeId: row.type_id,
    typeKey: row.type_key,
    typeName: row.type_name,
    loggedAt: row.logged_at,
    severity: row.severity,
    side: row.side as Side | null,
    triggers: JSON.parse(row.triggers) as string[],
    medication: row.medication,
    kneeDetails: row.knee_details ? (JSON.parse(row.knee_details) as KneeDetails) : null,
    note: row.note,
  };
}

type TypeRow = {
  id: number;
  key: string;
  name: string;
  sort_order: number;
  joint_details: number;
};

const TYPE_SELECT = 'SELECT id, key, name, sort_order, joint_details FROM symptom_type';

function mapType(r: TypeRow): SymptomType {
  return {
    id: r.id,
    key: r.key,
    name: r.name,
    sortOrder: r.sort_order,
    jointDetails: r.joint_details === 1,
  };
}

export async function listTypes(db: SQLiteDatabase): Promise<SymptomType[]> {
  const rows = await db.getAllAsync<TypeRow>(
    `${TYPE_SELECT} WHERE is_active = 1 ORDER BY sort_order, id`,
  );
  return rows.map(mapType);
}

export async function getType(db: SQLiteDatabase, id: number): Promise<SymptomType | null> {
  const row = await db.getFirstAsync<TypeRow>(`${TYPE_SELECT} WHERE id = ?`, [id]);
  return row ? mapType(row) : null;
}

export async function createType(
  db: SQLiteDatabase,
  name: string,
  jointDetails: boolean,
): Promise<number> {
  const next = await db.getFirstAsync<{ n: number }>(
    'SELECT COALESCE(MAX(sort_order), 0) + 1 AS n FROM symptom_type',
  );
  const result = await db.runAsync(
    'INSERT INTO symptom_type (key, name, sort_order, joint_details) VALUES (?, ?, ?, ?)',
    [`t_${Date.now()}`, name, next?.n ?? 1, jointDetails ? 1 : 0],
  );
  return result.lastInsertRowId;
}

export async function updateType(
  db: SQLiteDatabase,
  id: number,
  name: string,
  jointDetails: boolean,
): Promise<void> {
  await db.runAsync('UPDATE symptom_type SET name = ?, joint_details = ? WHERE id = ?', [
    name,
    jointDetails ? 1 : 0,
    id,
  ]);
}

/** Archiviert statt zu löschen, damit bestehende Einträge erhalten bleiben. */
export async function archiveType(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('UPDATE symptom_type SET is_active = 0 WHERE id = ?', [id]);
}

export async function listLogs(
  db: SQLiteDatabase,
  options: { typeId?: number; limit?: number } = {},
): Promise<SymptomLog[]> {
  const { typeId, limit = 200 } = options;
  const where = typeId ? 'WHERE l.type_id = ?' : '';
  const params = typeId ? [typeId, limit] : [limit];
  const rows = await db.getAllAsync<LogRow>(
    `${LOG_SELECT} ${where} ORDER BY l.logged_at DESC LIMIT ?`,
    params,
  );
  return rows.map(mapLog);
}

export async function getLog(db: SQLiteDatabase, id: number): Promise<SymptomLog | null> {
  const row = await db.getFirstAsync<LogRow>(`${LOG_SELECT} WHERE l.id = ?`, [id]);
  return row ? mapLog(row) : null;
}

function toParams(input: SymptomLogInput) {
  return [
    input.typeId,
    input.loggedAt,
    input.severity,
    input.side,
    JSON.stringify(input.triggers),
    input.medication,
    input.kneeDetails ? JSON.stringify(input.kneeDetails) : null,
    input.note,
  ];
}

export async function insertLog(db: SQLiteDatabase, input: SymptomLogInput): Promise<void> {
  await db.runAsync(
    `INSERT INTO symptom_log
       (type_id, logged_at, severity, side, triggers, medication, knee_details, note)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    toParams(input),
  );
}

export async function updateLog(
  db: SQLiteDatabase,
  id: number,
  input: SymptomLogInput,
): Promise<void> {
  await db.runAsync(
    `UPDATE symptom_log SET type_id = ?, logged_at = ?, severity = ?, side = ?,
       triggers = ?, medication = ?, knee_details = ?, note = ? WHERE id = ?`,
    [...toParams(input), id],
  );
}

export async function deleteLog(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM symptom_log WHERE id = ?', [id]);
}

/** Höchste Schmerzstärke pro lokalem Tag der letzten `days` Tage, lückenlos. */
export async function dailyMax(
  db: SQLiteDatabase,
  typeId: number | undefined,
  dayKeys: string[],
): Promise<DailyMax[]> {
  const since = new Date();
  since.setDate(since.getDate() - dayKeys.length);
  const filter = typeId ? 'AND type_id = ?' : '';
  const params = typeId ? [since.toISOString(), typeId] : [since.toISOString()];
  const rows = await db.getAllAsync<{ day: string; max_severity: number }>(
    `SELECT date(logged_at, 'localtime') AS day, MAX(severity) AS max_severity
     FROM symptom_log WHERE logged_at >= ? ${filter} GROUP BY day`,
    params,
  );
  const byDay = new Map(rows.map((r) => [r.day, r.max_severity]));
  return dayKeys.map((key) => ({ key, max: byDay.get(key) ?? null }));
}

