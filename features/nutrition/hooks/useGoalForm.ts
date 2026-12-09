import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import { calculateGoal } from '../calc';
import { getGoal, getProfile, saveGoal, saveProfile } from '../goalRepository';
import type { GoalKind, Macros, NutritionProfile, Sex } from '../types';
import { toast } from '@/features/feedback/feedback';

const DEFAULT_PROFILE: NutritionProfile = {
  weightKg: 80,
  heightCm: 180,
  age: 30,
  sex: 'm',
  activity: 1.55,
  goal: 'maintain',
};

/** Profil und Tagesziele. Der Rechner füllt die Ziele vor, du kannst sie danach von Hand ändern. */
export function useGoalForm() {
  const db = useSQLiteContext();
  const router = useRouter();
  const [profile, setProfile] = useState<NutritionProfile>(DEFAULT_PROFILE);
  const [goal, setGoal] = useState<Macros | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([getProfile(db), getGoal(db)]).then(([storedProfile, storedGoal]) => {
      if (!active) return;
      if (storedProfile) setProfile(storedProfile);
      setGoal(storedGoal.goal);
      setReady(true);
    });
    return () => {
      active = false;
    };
  }, [db]);

  const patch = (changes: Partial<NutritionProfile>) => setProfile((p) => ({ ...p, ...changes }));
  const setSex = (sex: Sex) => patch({ sex });
  const setKind = (goalKind: GoalKind) => patch({ goal: goalKind });
  const calculate = () => setGoal(calculateGoal(profile));
  const patchGoal = (changes: Partial<Macros>) => setGoal((g) => (g ? { ...g, ...changes } : g));

  const save = async () => {
    if (!goal) return;
    await Promise.all([saveGoal(db, goal), saveProfile(db, profile)]);
    toast.success('Ernährungsziele gespeichert');
    router.back();
  };

  return { profile, patch, setSex, setKind, goal, patchGoal, calculate, save, ready };
}
