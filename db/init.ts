import type { SQLiteDatabase } from 'expo-sqlite';

import { getJsonSetting, setJsonSetting } from '@/features/settings/settingsRepository';
import { importCatalog } from '@/features/training/catalogImport';
import { migrate } from './migrations';

const CATALOG_FLAG = 'catalog_imported';

/** Migrationen und einmaliger Import des Übungskatalogs beim App-Start. */
export async function initDatabase(db: SQLiteDatabase): Promise<void> {
  await migrate(db);
  if (await getJsonSetting<boolean>(db, CATALOG_FLAG)) return;
  try {
    await importCatalog(db);
    await setJsonSetting(db, CATALOG_FLAG, true);
  } catch (e) {
    // Die App soll trotzdem starten, der Import läuft beim nächsten Start erneut.
    console.warn('Katalog-Import fehlgeschlagen', e);
  }
}
