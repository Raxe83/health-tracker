import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import { countImported, importCatalog } from '../catalogImport';

/** Stand und Start des Katalog-Imports. `version` steigt nach jedem Import, damit Listen neu laden. */
export function useCatalogImport() {
  const db = useSQLiteContext();
  const [imported, setImported] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;
    countImported(db).then((n) => active && setImported(n));
    return () => {
      active = false;
    };
  }, [db, version]);

  const start = async () => {
    setBusy(true);
    setError(null);
    try {
      await importCatalog(db);
      setVersion((v) => v + 1);
    } catch (e) {
      const detail = e instanceof Error ? e.message : String(e);
      setError(`Der Import ist fehlgeschlagen: ${detail}`);
    } finally {
      setBusy(false);
    }
  };

  return { imported, busy, error, start, version };
}
