import { useFocusEffect, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import { getFood, setServing } from '../foodRepository';
import { asMeal, dayKey, scaleMacros } from '../format';
import { addMeal, deleteMeal, getMealEntry, updateMeal } from '../mealRepository';
import type { Food, Macros, MealEntry, MealType } from '../types';
import { toast } from '@/features/feedback/feedback';

const DEFAULT_GRAMS = 100;

type Options = { foodId?: number; entryId?: number; meal?: string; day?: string };

/** Menge erfassen (neues Lebensmittel) oder einen bestehenden Eintrag bearbeiten. */
export function useMealForm({ foodId, entryId, meal: mealParam, day: dayParam }: Options) {
  const db = useSQLiteContext();
  const router = useRouter();
  const [food, setFood] = useState<Food | null>(null);
  const [entry, setEntry] = useState<MealEntry | null>(null);
  const [grams, setGrams] = useState<number | null>(null);
  // null: nur das Lebensmittel behalten, nichts für den Tag eintragen.
  const [meal, setMeal] = useState<MealType | null>(asMeal(mealParam));
  const [ready, setReady] = useState(false);
  const day = entry?.day ?? dayParam ?? dayKey();

  // Beim Rückkehr vom Bearbeiten des Lebensmittels neu laden, die Menge bleibt erhalten.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        const loadedEntry = entryId ? await getMealEntry(db, entryId) : null;
        const id = foodId ?? loadedEntry?.foodId ?? null;
        const loadedFood = id ? await getFood(db, id) : null;
        if (!active) return;
        setEntry(loadedEntry);
        setFood(loadedFood);
        if (loadedEntry) setMeal(loadedEntry.meal);
        setGrams((current) => current ?? loadedEntry?.grams ?? loadedFood?.servingG ?? DEFAULT_GRAMS);
        setReady(true);
      })();
      return () => {
        active = false;
      };
    }, [db, foodId, entryId]),
  );

  const amount = grams ?? 0;
  let preview: Macros | null = null;
  if (entry) {
    const per100 = entry.grams > 0 ? scaleMacros(entry, 10000 / entry.grams) : null;
    preview = per100 ? scaleMacros(per100, amount) : null;
  } else if (food) {
    preview = scaleMacros(food, amount);
  }

  // Ohne Mahlzeit zählt die Menge nicht, das Lebensmittel ist bereits gespeichert.
  const canSave = (Boolean(entry) || Boolean(food)) && (meal === null || amount > 0);

  const save = async () => {
    if (!canSave) return;
    if (entry) {
      await updateMeal(db, entry, amount, meal ?? entry.meal);
      toast.success('Eintrag aktualisiert');
      router.back();
    } else if (food) {
      if (meal) await addMeal(db, food, meal, day, amount);
      toast.success(meal ? `${food.name} hinzugefügt` : 'Lebensmittel gespeichert');
      router.dismissAll();
    }
  };

  const remove = async () => {
    if (!entry) return;
    await deleteMeal(db, entry.id);
    toast.deleted('Eintrag gelöscht');
    router.back();
  };

  /** Merkt sich die Portion beim Lebensmittel und stellt die Menge auf eine davon. */
  const saveServing = async (servingG: number, servingLabel: string | null) => {
    if (!food) return;
    await setServing(db, food.id, servingG, servingLabel);
    setFood({ ...food, servingG, servingLabel });
    setGrams(servingG);
  };

  return { food, entry, grams, setGrams, meal, setMeal, preview, ready, canSave, save, remove, saveServing };
}
