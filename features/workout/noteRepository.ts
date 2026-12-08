import type { SQLiteDatabase } from 'expo-sqlite';

export type ExerciseNote = { id: number; text: string; pinned: boolean };

type NoteRow = { id: number; text: string; pinned: number };

/** Angeheftete Notizen der Übung plus die temporären dieser Einheit. Angeheftete zuerst. */
export async function listNotes(db: SQLiteDatabase, exerciseId: number, sessionId: number): Promise<ExerciseNote[]> {
  const rows = await db.getAllAsync<NoteRow>(
    `SELECT id, text, pinned FROM exercise_note
     WHERE exercise_id = ? AND (pinned = 1 OR session_id = ?)
     ORDER BY pinned DESC, id`,
    [exerciseId, sessionId],
  );
  return rows.map((r) => ({ id: r.id, text: r.text, pinned: r.pinned === 1 }));
}

export async function addNote(
  db: SQLiteDatabase,
  exerciseId: number,
  sessionId: number,
  text: string,
  pinned: boolean,
): Promise<void> {
  await db.runAsync('INSERT INTO exercise_note (exercise_id, session_id, text, pinned) VALUES (?, ?, ?, ?)', [
    exerciseId,
    sessionId,
    text,
    pinned ? 1 : 0,
  ]);
}

export async function setNotePinned(db: SQLiteDatabase, id: number, pinned: boolean): Promise<void> {
  await db.runAsync('UPDATE exercise_note SET pinned = ? WHERE id = ?', [pinned ? 1 : 0, id]);
}

export async function deleteNote(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM exercise_note WHERE id = ?', [id]);
}

/** Nur die angehefteten Notizen einer Übung, z. B. für die Detailansicht. */
export async function listPinnedNotes(db: SQLiteDatabase, exerciseId: number): Promise<ExerciseNote[]> {
  const rows = await db.getAllAsync<NoteRow>(
    'SELECT id, text, pinned FROM exercise_note WHERE exercise_id = ? AND pinned = 1 ORDER BY id',
    [exerciseId],
  );
  return rows.map((r) => ({ id: r.id, text: r.text, pinned: true }));
}
