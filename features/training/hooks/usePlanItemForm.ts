import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import { deletePlanItem, getPlanItem, updatePlanItem } from '../planRepository';
import type { PlanItem } from '../types';
import { toast } from '@/features/feedback/feedback';

export function usePlanItemForm(id: number) {
  const db = useSQLiteContext();
  const router = useRouter();
  const [item, setItem] = useState<PlanItem | null>(null);
  const [sets, setSets] = useState<number | null>(3);
  const [reps, setReps] = useState<number | null>(10);
  const [weight, setWeight] = useState<number | null>(null);
  const [restSec, setRestSec] = useState<number | null>(90);

  useEffect(() => {
    let active = true;
    getPlanItem(db, id).then((loaded) => {
      if (!loaded || !active) return;
      setItem(loaded);
      setSets(loaded.sets);
      setReps(loaded.reps);
      setWeight(loaded.weight);
      setRestSec(loaded.restSec);
    });
    return () => {
      active = false;
    };
  }, [db, id]);

  const save = async () => {
    await updatePlanItem(db, id, {
      sets: Math.max(1, sets ?? 1),
      reps: Math.max(1, reps ?? 1),
      weight: item?.mode === 'weight_reps' ? weight : null,
      restSec: restSec ?? 0,
    });
    toast.success('Übung angepasst');
    router.back();
  };

  const remove = async () => {
    await deletePlanItem(db, id);
    toast.deleted('Übung aus dem Plan entfernt');
    router.back();
  };

  return { item, sets, setSets, reps, setReps, weight, setWeight, restSec, setRestSec, save, remove };
}
