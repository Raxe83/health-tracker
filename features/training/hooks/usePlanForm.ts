import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import { createPlan, getPlan, updatePlan } from '../planRepository';

export function usePlanForm(id?: number) {
  const db = useSQLiteContext();
  const router = useRouter();
  const [name, setName] = useState('');
  const [isRehab, setIsRehab] = useState(false);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!id) return;
    let active = true;
    getPlan(db, id).then((plan) => {
      if (!plan || !active) return;
      setName(plan.name);
      setIsRehab(plan.isRehab);
      setNote(plan.note ?? '');
    });
    return () => {
      active = false;
    };
  }, [db, id]);

  const canSave = name.trim().length > 0;

  const save = async () => {
    if (!canSave) return;
    const input = { name: name.trim(), isRehab, note: note.trim() || null };
    if (id) {
      await updatePlan(db, id, input);
      router.back();
      return;
    }
    const newId = await createPlan(db, input);
    router.replace({ pathname: '/plan/[id]', params: { id: String(newId) } });
  };

  return { name, setName, isRehab, setIsRehab, note, setNote, canSave, save, isEdit: Boolean(id) };
}
