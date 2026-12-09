import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import { getApiKey } from '@/features/settings/apiKey';
import { useFocusLoad } from '@/hooks/useFocusLoad';
import { AiError, estimateMeal, type AiItem } from '../aiMeal';
import { createFood, findFoodByName, getFood, updateFood } from '../foodRepository';
import { asMeal, dayKey, scaleMacros, sumMacros } from '../format';
import { addMeal } from '../mealRepository';
import type { MealType } from '../types';

export type ReviewItem = AiItem & { key: number; remembered: boolean };
type Phase = 'idle' | 'analyzing' | 'review' | 'saving';
type Source = 'camera' | 'library';

const PICKER_QUALITY = 0.5;

/** Foto aufnehmen, per AI schätzen lassen, prüfen und als Mahlzeit speichern. */
export function useMealPhoto(mealParam?: string, dayParam?: string) {
  const db = useSQLiteContext();
  const router = useRouter();
  const loadKey = useCallback(async () => Boolean(await getApiKey()), []);
  const hasKey = useFocusLoad<boolean>(false, loadKey);
  const [phase, setPhase] = useState<Phase>('idle');
  const [error, setError] = useState<string | null>(null);
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [items, setItems] = useState<ReviewItem[]>([]);
  const [meal, setMeal] = useState<MealType | null>(asMeal(mealParam));
  const day = dayParam ?? dayKey();

  /** Gespeicherte Korrekturen haben Vorrang vor der Schätzung der AI. */
  const withMemory = async (estimated: AiItem[]): Promise<ReviewItem[]> =>
    Promise.all(
      estimated.map(async (item, index) => {
        const known = await findFoodByName(db, item.name);
        if (!known) return { ...item, key: index, remembered: false };
        return {
          ...item,
          kcal: known.kcal,
          protein: known.protein,
          carbs: known.carbs,
          fat: known.fat,
          key: index,
          remembered: true,
        };
      }),
    );

  const pick = async (source: Source) => {
    setError(null);
    const key = await getApiKey();
    if (!key) {
      setError('Trage zuerst deinen API-Key in den Einstellungen ein.');
      return;
    }
    const permission =
      source === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError('Ohne Zugriff kann die App kein Foto verwenden.');
      return;
    }
    const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: PICKER_QUALITY, base64: true };
    const result =
      source === 'camera'
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync(options);
    const asset = result.canceled ? null : result.assets[0];
    if (!asset?.base64) return;

    setImageUri(asset.uri);
    setPhase('analyzing');
    try {
      const estimated = await estimateMeal(asset.base64, asset.mimeType ?? 'image/jpeg', key);
      if (estimated.length === 0) {
        setError('Auf dem Foto wurde kein Essen erkannt.');
        setPhase('idle');
        return;
      }
      setItems(await withMemory(estimated));
      setPhase('review');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      setError(e instanceof AiError ? e.message : 'Die Schätzung ist fehlgeschlagen.');
      setPhase('idle');
    }
  };

  const updateItem = (key: number, patch: Partial<AiItem>) =>
    setItems((current) => current.map((i) => (i.key === key ? { ...i, ...patch } : i)));
  const removeItem = (key: number) => setItems((current) => current.filter((i) => i.key !== key));

  const total = sumMacros(items.map((i) => scaleMacros(i, i.grams)));
  const canSave = items.length > 0 && items.every((i) => i.name.trim().length > 0 && i.grams > 0);

  /** Speichert jede Zutat als Lebensmittel (oder aktualisiert das gleichnamige) und loggt die Menge, falls eine Mahlzeit gewählt ist. */
  const save = async () => {
    if (!canSave) return;
    setPhase('saving');
    for (const item of items) {
      const name = item.name.trim();
      const existing = await findFoodByName(db, name);
      let id: number;
      if (existing) {
        id = existing.id;
        if (!existing.recipeId) {
          const { id: _id, recipeId: _recipe, ...rest } = existing;
          await updateFood(db, id, { ...rest, kcal: item.kcal, protein: item.protein, carbs: item.carbs, fat: item.fat });
        }
      } else {
        id = await createFood(db, {
          name, brand: null, barcode: null, kcal: item.kcal, protein: item.protein, carbs: item.carbs,
          fat: item.fat, fiber: null, sugar: null, salt: null, servingG: null, servingLabel: null, source: 'custom',
        });
      }
      if (!meal) continue;
      const food = await getFood(db, id);
      if (food) await addMeal(db, food, meal, day, item.grams);
    }
    router.dismissAll();
  };

  return { phase, error, imageUri, items, meal, setMeal, hasKey, pick, updateItem, removeItem, total, canSave, save };
}
