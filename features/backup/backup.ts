import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import {
  backupDatabaseAsync,
  defaultDatabaseDirectory,
  deleteDatabaseAsync,
  openDatabaseAsync,
  type SQLiteDatabase,
} from 'expo-sqlite';

import { initDatabase } from '@/db/init';
import { SCHEMA_VERSION } from '@/db/migrations';
import { dayKey } from '@/utils/date';
import { checkBackup } from './checkBackup';

const RESTORE_NAME = 'restore.db';

/** Schreibt die ganze Datenbank in eine Datei und öffnet das Teilen-Menü. Der API-Key ist nicht enthalten. */
export async function exportBackup(db: SQLiteDatabase): Promise<void> {
  const file = new File(Paths.cache, `health-tracker-${dayKey(new Date())}.db`);
  file.create({ overwrite: true });
  await file.write(await db.serializeAsync());
  await Sharing.shareAsync(file.uri, { mimeType: 'application/octet-stream', dialogTitle: 'Sicherung speichern' });
}

/** Lässt eine Sicherungsdatei wählen. null bei Abbruch. */
export async function pickBackup(): Promise<string | null> {
  const result = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
  return result.canceled ? null : result.assets[0].uri;
}

/**
 * Ersetzt alle Daten durch die der Sicherung. Die Datei wird zuerst geprüft, bei einem Fehler bleiben die
 * bisherigen Daten unverändert. Ältere Sicherungen werden danach auf den aktuellen Stand migriert.
 */
export async function restoreBackup(db: SQLiteDatabase, uri: string): Promise<void> {
  const directory = String(defaultDatabaseDirectory);
  const target = new File(directory.startsWith('file://') ? directory : `file://${directory}`, RESTORE_NAME);
  if (target.exists) target.delete();
  await new File(uri).copy(target);

  const source = await openDatabaseAsync(RESTORE_NAME, { useNewConnection: true });
  try {
    await checkBackup(source, SCHEMA_VERSION);
    await backupDatabaseAsync({ sourceDatabase: source, destDatabase: db });
  } finally {
    await source.closeAsync();
    await deleteDatabaseAsync(RESTORE_NAME).catch(() => undefined);
  }
  await initDatabase(db);
}
