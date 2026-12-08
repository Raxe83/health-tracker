import type { SQLiteDatabase } from 'expo-sqlite';

/** Fehler mit einer Meldung, die so angezeigt werden kann. */
export class BackupError extends Error {}

const REQUIRED_TABLES = ['setting', 'exercise', 'plan', 'symptom_log', 'workout_session'];
const NOT_A_BACKUP = 'Diese Datei ist keine Sicherung dieser App.';

/** Prüft, ob die gewählte Datei eine unbeschädigte Sicherung ist, die diese App-Version lesen kann. */
export async function checkBackup(source: SQLiteDatabase, schemaVersion: number): Promise<void> {
  let version = 0;
  let tables: string[] = [];
  try {
    const check = await source.getFirstAsync<{ quick_check: string }>('PRAGMA quick_check');
    if (check?.quick_check !== 'ok') throw new BackupError('Die Datei ist beschädigt.');
    version = (await source.getFirstAsync<{ user_version: number }>('PRAGMA user_version'))?.user_version ?? 0;
    const rows = await source.getAllAsync<{ name: string }>("SELECT name FROM sqlite_master WHERE type = 'table'");
    tables = rows.map((r) => r.name);
  } catch (e) {
    // Beliebige andere Dateien scheitern schon beim ersten Lesen.
    throw e instanceof BackupError ? e : new BackupError(NOT_A_BACKUP);
  }
  if (version < 1 || !REQUIRED_TABLES.every((t) => tables.includes(t))) throw new BackupError(NOT_A_BACKUP);
  if (version > schemaVersion) {
    throw new BackupError('Die Sicherung stammt aus einer neueren App-Version. Aktualisiere zuerst die App.');
  }
}
