import type { SQLiteDatabase } from 'expo-sqlite';

import { groupOfMuscles, parseMuscles, serializeMuscles } from './muscles';
import type { Exercise, ExerciseCategory, ExerciseInput, ExerciseMode } from './types';

type Row = {
  id: number;
  name: string;
  muscle_group: string;
  category: string;
  mode: string;
  note: string | null;
  is_custom: number;
  equipment: string;
  primary_muscles: string;
  secondary_muscles: string;
  instructions: string;
  images: string;
  link: string | null;
};

const parseList = (value: string): string[] => {
  try {
    const list: unknown = JSON.parse(value);
    return Array.isArray(list) ? list.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
};

const SELECT = 'SELECT id, name, muscle_group, category, mode, note, is_custom, equipment, primary_muscles, secondary_muscles, instructions, images, link FROM exercise';

function map(r: Row): Exercise {
  return {
    id: r.id,
    name: r.name,
    muscleGroup: r.muscle_group,
    category: r.category as ExerciseCategory,
    mode: r.mode as ExerciseMode,
    note: r.note,
    isCustom: r.is_custom === 1,
    equipment: r.equipment,
    primaryMuscles: parseMuscles(r.primary_muscles),
    secondaryMuscles: parseMuscles(r.secondary_muscles),
    instructions: parseList(r.instructions),
    images: parseList(r.images),
    link: r.link,
  };
}

export async function listExercises(
  db: SQLiteDatabase,
  filter: { category?: ExerciseCategory; query?: string; equipment?: string } = {},
): Promise<Exercise[]> {
  const where = ['is_active = 1'];
  const params: string[] = [];
  if (filter.category) {
    where.push('category = ?');
    params.push(filter.category);
  }
  if (filter.equipment) {
    where.push('equipment = ?');
    params.push(filter.equipment);
  }
  const query = filter.query?.trim();
  if (query) {
    where.push('name LIKE ?');
    params.push(`%${query}%`);
  }
  const rows = await db.getAllAsync<Row>(
    `${SELECT} WHERE ${where.join(' AND ')} ORDER BY name COLLATE NOCASE`,
    params,
  );
  return rows.map(map);
}

export async function getExercise(db: SQLiteDatabase, id: number): Promise<Exercise | null> {
  const row = await db.getFirstAsync<Row>(`${SELECT} WHERE id = ?`, [id]);
  return row ? map(row) : null;
}

export async function createExercise(db: SQLiteDatabase, input: ExerciseInput): Promise<number> {
  const result = await db.runAsync(
    `INSERT INTO exercise (name, muscle_group, category, mode, note, is_custom, equipment, primary_muscles, secondary_muscles, instructions, link)
     VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?)`,
    [
      input.name, groupOfMuscles(input.primaryMuscles), input.category, input.mode, input.note,
      input.equipment, serializeMuscles(input.primaryMuscles), serializeMuscles(input.secondaryMuscles),
      JSON.stringify(input.instructions), input.link,
    ],
  );
  return result.lastInsertRowId;
}

export async function updateExercise(
  db: SQLiteDatabase,
  id: number,
  input: ExerciseInput,
): Promise<void> {
  await db.runAsync(
    `UPDATE exercise SET name = ?, muscle_group = ?, category = ?, mode = ?, note = ?,
       equipment = ?, primary_muscles = ?, secondary_muscles = ?, instructions = ?, link = ? WHERE id = ?`,
    [
      input.name, groupOfMuscles(input.primaryMuscles), input.category, input.mode, input.note,
      input.equipment, serializeMuscles(input.primaryMuscles), serializeMuscles(input.secondaryMuscles),
      JSON.stringify(input.instructions), input.link, id,
    ],
  );
}

/** Archiviert, damit Pläne mit dieser Übung intakt bleiben. */
export async function archiveExercise(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('UPDATE exercise SET is_active = 0 WHERE id = ?', [id]);
}
