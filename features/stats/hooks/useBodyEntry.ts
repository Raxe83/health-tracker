import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import { BODY_KINDS } from '../constants';
import { addMeasurement, deleteMeasurement, latestMeasurement } from '../repository';
import type { BodyKind } from '../types';
import { useBodySeries } from './useStats';
import { toast } from '@/features/feedback/feedback';

/** Messung erfassen. Der Startwert ist die letzte Messung der gewählten Art. */
export function useBodyEntry(initialKind: BodyKind) {
  const db = useSQLiteContext();
  const router = useRouter();
  const [kind, setKind] = useState<BodyKind>(initialKind);
  const [value, setValue] = useState<number | null>(null);
  const [ready, setReady] = useState(false);
  const [version, setVersion] = useState(0);
  const series = useBodySeries(kind, version);
  const config = BODY_KINDS.find((k) => k.key === kind) ?? BODY_KINDS[0];

  useEffect(() => {
    let active = true;
    latestMeasurement(db, kind).then((last) => {
      if (!active) return;
      setValue(last?.value ?? config.fallback);
      setReady(true);
      // Neuer Schlüssel erzwingt, dass das Zahlenfeld den neuen Startwert übernimmt.
      setVersion((v) => v + 1);
    });
    return () => {
      active = false;
    };
  }, [db, kind, config.fallback]);

  const save = async () => {
    if (!value || value <= 0) return;
    await addMeasurement(db, kind, value);
    toast.success('Messung gespeichert');
    router.back();
  };

  const remove = async (id: number) => {
    await deleteMeasurement(db, id);
    toast.deleted('Messung gelöscht');
    setVersion((v) => v + 1);
  };

  return { kind, setKind, value, setValue, ready, version, config, entries: series.entries, save, remove };
}
