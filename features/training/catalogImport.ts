import type { SQLiteDatabase } from 'expo-sqlite';

import { groupOfMuscles, serializeMuscles, type MuscleKey } from './muscles';

/** Bilder des Katalogs liegen auf GitHub (Free Exercise DB, Unlicense). Pfad plus Datei ergibt die Adresse. */
export const CATALOG_IMAGE_BASE = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/';
export const catalogImage = (path: string): string => `${CATALOG_IMAGE_BASE}${path}`;

type CatalogEntry = {
  id: string;
  name: string;
  equipment: string;
  category: 'strength' | 'mobility' | 'cardio';
  mode: 'weight_reps' | 'reps' | 'time';
  primary: MuscleKey[];
  secondary: MuscleKey[];
  instructions: string[];
  images: string[];
};

const BATCH = 100;

export async function countImported(db: SQLiteDatabase): Promise<number> {
  const row = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM exercise WHERE source_id IS NOT NULL');
  return row?.n ?? 0;
}

/**
 * Übernimmt den mitgelieferten Katalog in die Übungsbibliothek. Läuft beliebig oft: schon importierte
 * Übungen (source_id) und Übungen mit gleichem Namen bleiben unberührt. Liefert die Zahl neuer Übungen.
 */
export async function importCatalog(db: SQLiteDatabase, onProgress?: (done: number, total: number) => void): Promise<number> {
  // Festes require statt dynamischem import(): Metro lädt die Datei so zuverlässig mit, auch in Expo Go.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const catalog = require('./data/exerciseCatalog.json') as CatalogEntry[];
  const names = new Set(
    (await db.getAllAsync<{ name: string }>('SELECT name FROM exercise WHERE is_active = 1')).map((r) => r.name.toLowerCase()),
  );
  const todo = catalog.filter((e) => !names.has(e.name.toLowerCase()));

  let added = 0;
  for (let i = 0; i < todo.length; i += BATCH) {
    await db.withTransactionAsync(async () => {
      for (const e of todo.slice(i, i + BATCH)) {
        const result = await db.runAsync(
          `INSERT OR IGNORE INTO exercise
             (name, muscle_group, category, mode, note, is_custom, equipment, primary_muscles, secondary_muscles,
              source_id, instructions, images)
           VALUES (?, ?, ?, ?, NULL, 0, ?, ?, ?, ?, ?, ?)`,
          [
            e.name, groupOfMuscles(e.primary), e.category, e.mode, e.equipment,
            serializeMuscles(e.primary), serializeMuscles(e.secondary),
            e.id, JSON.stringify(e.instructions), JSON.stringify(e.images),
          ],
        );
        added += result.changes;
      }
    });
    onProgress?.(Math.min(i + BATCH, todo.length), todo.length);
  }
  return added;
}
