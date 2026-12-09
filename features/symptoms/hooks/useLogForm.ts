import { useFocusEffect, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';

import { EMPTY_KNEE_DETAILS } from '../constants';
import { deleteLog, getLog, insertLog, listTypes, updateLog } from '../repository';
import type { KneeDetails, Side, SymptomLogInput, SymptomType } from '../types';
import { toast } from '@/features/feedback/feedback';

type Params = { id?: number; initialTypeId?: number };

export function useLogForm({ id, initialTypeId }: Params) {
  const db = useSQLiteContext();
  const router = useRouter();

  const [types, setTypes] = useState<SymptomType[]>([]);
  const [typeId, setTypeId] = useState<number | null>(initialTypeId ?? null);
  const [loggedAt, setLoggedAt] = useState(() => new Date().toISOString());
  const [severity, setSeverity] = useState(3);
  const [side, setSide] = useState<Side | null>(null);
  const [triggers, setTriggers] = useState<string[]>([]);
  const [medication, setMedication] = useState('');
  const [note, setNote] = useState('');
  const [kneeDetails, setKneeDetails] = useState<KneeDetails>(EMPTY_KNEE_DETAILS);

  // Typen bei jedem Fokus neu laden, damit ein eben angelegtes Symptom sofort auswählbar ist.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      listTypes(db).then((loaded) => {
        if (!active) return;
        setTypes(loaded);
        setTypeId((current) => current ?? loaded[0]?.id ?? null);
      });
      return () => {
        active = false;
      };
    }, [db]),
  );

  useEffect(() => {
    if (!id) return;
    let active = true;
    getLog(db, id).then((log) => {
      if (!log || !active) return;
      setTypeId(log.typeId);
      setLoggedAt(log.loggedAt);
      setSeverity(log.severity);
      setSide(log.side);
      setTriggers(log.triggers);
      setMedication(log.medication ?? '');
      setNote(log.note ?? '');
      setKneeDetails(log.kneeDetails ?? EMPTY_KNEE_DETAILS);
    });
    return () => {
      active = false;
    };
  }, [db, id]);

  const hasJointDetails = types.find((t) => t.id === typeId)?.jointDetails ?? false;

  const toggleTrigger = (name: string) =>
    setTriggers((prev) => (prev.includes(name) ? prev.filter((t) => t !== name) : [...prev, name]));

  const save = async () => {
    if (typeId === null) return;
    const input: SymptomLogInput = {
      typeId,
      loggedAt,
      severity,
      side,
      triggers,
      medication: medication.trim() || null,
      kneeDetails: hasJointDetails ? kneeDetails : null,
      note: note.trim() || null,
    };
    if (id) await updateLog(db, id, input);
    else await insertLog(db, input);
    toast.success(id ? 'Eintrag aktualisiert' : 'Eintrag gespeichert');
    router.back();
  };

  const remove = async () => {
    if (!id) return;
    await deleteLog(db, id);
    toast.deleted('Eintrag gelöscht');
    router.back();
  };

  return {
    types, typeId, setTypeId, severity, setSeverity, side, setSide, triggers, toggleTrigger,
    medication, setMedication, note, setNote, kneeDetails, setKneeDetails, hasJointDetails,
    isEdit: Boolean(id), save, remove,
  };
}
