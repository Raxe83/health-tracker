import type { SQLiteDatabase } from 'expo-sqlite';

import { doneKey, type Reminder, type RepeatKind } from './logic';

type Row = {
  id: number;
  title: string;
  note: string | null;
  hour: number;
  minute: number;
  repeat: RepeatKind;
  interval_days: number;
  weekdays: string;
  start_day: string;
  is_active: number;
};

const map = (r: Row): Reminder => ({
  id: r.id,
  title: r.title,
  note: r.note,
  hour: r.hour,
  minute: r.minute,
  repeat: r.repeat,
  intervalDays: r.interval_days,
  weekdays: r.weekdays ? r.weekdays.split(',').map(Number) : [],
  startDay: r.start_day,
  isActive: r.is_active === 1,
});

export type ReminderInput = Omit<Reminder, 'id'>;

export async function listReminders(db: SQLiteDatabase): Promise<Reminder[]> {
  const rows = await db.getAllAsync<Row>('SELECT * FROM reminder ORDER BY hour, minute, title COLLATE NOCASE');
  return rows.map(map);
}

export async function getReminder(db: SQLiteDatabase, id: number): Promise<Reminder | null> {
  const row = await db.getFirstAsync<Row>('SELECT * FROM reminder WHERE id = ?', [id]);
  return row ? map(row) : null;
}

export async function saveReminder(db: SQLiteDatabase, input: ReminderInput, id?: number): Promise<void> {
  const values = [
    input.title, input.note, input.hour, input.minute, input.repeat, input.intervalDays,
    input.weekdays.join(','), input.startDay, input.isActive ? 1 : 0,
  ];
  if (id) {
    await db.runAsync(
      `UPDATE reminder SET title = ?, note = ?, hour = ?, minute = ?, repeat = ?, interval_days = ?,
         weekdays = ?, start_day = ?, is_active = ? WHERE id = ?`,
      [...values, id],
    );
  } else {
    await db.runAsync(
      `INSERT INTO reminder (title, note, hour, minute, repeat, interval_days, weekdays, start_day, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      values,
    );
  }
}

export async function deleteReminder(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM reminder WHERE id = ?', [id]);
}

/** Abgehakte Termine ab einem Tag, als Schlüssel "id|Tag". */
export async function listDone(db: SQLiteDatabase, fromDay: string): Promise<Set<string>> {
  const rows = await db.getAllAsync<{ reminder_id: number; day: string }>(
    'SELECT reminder_id, day FROM reminder_done WHERE day >= ?',
    [fromDay],
  );
  return new Set(rows.map((r) => doneKey(r.reminder_id, r.day)));
}

export async function setDone(db: SQLiteDatabase, reminderId: number, day: string, done: boolean): Promise<void> {
  if (done) {
    await db.runAsync('INSERT OR IGNORE INTO reminder_done (reminder_id, day) VALUES (?, ?)', [reminderId, day]);
  } else {
    await db.runAsync('DELETE FROM reminder_done WHERE reminder_id = ? AND day = ?', [reminderId, day]);
  }
}
