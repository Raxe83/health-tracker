import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useMemo, useState } from 'react';

import * as ImagePicker from 'expo-image-picker';

import { getApiKey } from '@/features/settings/apiKey';
import { AiError, estimateIngredients, readRecipeFromPhotos, suggestRecipe, type PhotoInput, type AiItem } from '../aiMeal';
import { archiveFood, createFood, findFoodByName, getFood } from '../foodRepository';
import { dayKey } from '../format';
import { listMealsForDay } from '../mealRepository';
import { calculateRecipe } from '../recipeCalc';
import { getRecipe, saveRecipe } from '../recipeRepository';
import type { Food, RecipeItem } from '../types';
import { useFoods } from './useNutrition';
import { toast } from '@/features/feedback/feedback';

type Options = { id?: number; fromMeal?: string; day?: string };

/** Welche AI-Hilfe gerade läuft, damit die Warteansicht passende Schritte zeigt. */
export type RecipeAiJob = 'photo' | 'suggest' | 'ingredients';

const DEFAULT_GRAMS = 100;

/** Rezept anlegen oder bearbeiten. Zutaten kommen aus den Lebensmitteln oder aus einer geloggten Mahlzeit. */
export function useRecipeForm({ id, fromMeal, day }: Options) {
  const db = useSQLiteContext();
  const router = useRouter();
  const [name, setName] = useState('');
  const [servings, setServings] = useState<number | null>(1);
  const [items, setItems] = useState<RecipeItem[]>([]);
  const [customTotal, setCustomTotal] = useState(false);
  const [totalG, setTotalG] = useState<number | null>(null);
  const [foodId, setFoodId] = useState<number | null>(null);
  const [steps, setSteps] = useState<string[]>([]);
  const [prepMinutes, setPrepMinutes] = useState<number | null>(null);
  const [ingredientText, setIngredientText] = useState('');
  const [aiJob, setAiJob] = useState<RecipeAiJob | null>(null);
  /** Zählt erfolgreiche AI-Ergebnisse, damit Zutaten und Schritte jedes Mal neu einblenden. */
  const [generation, setGeneration] = useState(0);
  const [aiError, setAiError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [ready, setReady] = useState(!id && !fromMeal);
  const foods = useFoods(query);

  useEffect(() => {
    if (!id && !fromMeal) return;
    let active = true;
    (async () => {
      if (id) {
        const recipe = await getRecipe(db, id);
        if (!recipe || !active) return;
        setName(recipe.name);
        setServings(recipe.servings);
        setItems(recipe.items);
        setFoodId(recipe.foodId);
        setCustomTotal(recipe.totalG !== null);
        setTotalG(recipe.totalG);
        setSteps(recipe.steps);
        setPrepMinutes(recipe.prepMinutes);
      } else {
        const entries = (await listMealsForDay(db, day ?? dayKey())).filter((e) => e.meal === fromMeal && e.foodId);
        const loaded: RecipeItem[] = [];
        for (const entry of entries) {
          const food = entry.foodId ? await getFood(db, entry.foodId) : null;
          if (food) loaded.push({ food, grams: entry.grams });
        }
        if (!active) return;
        setItems(loaded);
      }
      setReady(true);
    })();
    return () => {
      active = false;
    };
  }, [db, id, fromMeal, day]);

  const ingredientG = items.reduce((sum, i) => sum + i.grams, 0);
  const effectiveTotal = customTotal ? totalG : null;
  const totals = useMemo(
    () => calculateRecipe(items, servings ?? 1, effectiveTotal),
    [items, servings, effectiveTotal],
  );

  const addItem = (food: Food) => {
    if (items.some((i) => i.food.id === food.id) || food.id === foodId) return;
    setItems((current) => [...current, { food, grams: food.servingG ?? DEFAULT_GRAMS }]);
    setQuery('');
  };
  const removeItem = (foodIdToRemove: number) => setItems((c) => c.filter((i) => i.food.id !== foodIdToRemove));
  const setGrams = (foodIdToSet: number, grams: number | null) =>
    setItems((c) => c.map((i) => (i.food.id === foodIdToSet ? { ...i, grams: grams ?? 0 } : i)));

  const toggleCustomTotal = () => {
    if (!customTotal) setTotalG(Math.round(ingredientG));
    setCustomTotal(!customTotal);
  };

  const canSave = name.trim().length > 0 && items.length > 0 && (servings ?? 0) > 0 && items.every((i) => i.grams > 0);

  const save = async () => {
    if (!canSave) return;
    await saveRecipe(db, { name: name.trim(), servings: servings ?? 1, totalG: effectiveTotal, items, steps, prepMinutes }, id);
    toast.success('Gericht gespeichert');
    router.back();
  };

  const setStep = (index: number, text: string) => setSteps((c) => c.map((t, i) => (i === index ? text : t)));
  const addStep = () => setSteps((c) => [...c, '']);
  const removeStep = (index: number) => setSteps((c) => c.filter((_, i) => i !== index));

  /** Macht aus AI-Zutaten echte Lebensmittel: vorhandene gleichnamige werden genutzt, neue angelegt. */
  const toRecipeItems = async (list: AiItem[]): Promise<RecipeItem[]> => {
    const result: RecipeItem[] = [];
    for (const item of list) {
      let food = await findFoodByName(db, item.name);
      if (!food) {
        const newId = await createFood(db, {
          name: item.name, brand: null, barcode: null, kcal: item.kcal, protein: item.protein, carbs: item.carbs,
          fat: item.fat, fiber: null, sugar: null, salt: null, servingG: null, servingLabel: null, source: 'custom',
        });
        food = await getFood(db, newId);
      }
      if (!food || food.id === foodId) continue;
      const known = result.find((r) => r.food.id === food.id);
      if (known) known.grams += item.grams;
      else result.push({ food, grams: item.grams });
    }
    return result;
  };

  const mergeItems = (added: RecipeItem[]) =>
    setItems((current) => {
      const next = [...current];
      for (const a of added) {
        const existing = next.find((i) => i.food.id === a.food.id);
        if (existing) existing.grams += a.grams;
        else next.push(a);
      }
      return next.map((i) => ({ ...i }));
    });

  /** Führt eine AI-Hilfe aus. Liefert der Auftrag true, blenden die Ergebnisse neu ein und es gibt ein kurzes Feedback. */
  const runAi = async (kind: RecipeAiJob, job: () => Promise<boolean>, fallback = 'Die AI-Anfrage ist fehlgeschlagen.') => {
    setAiJob(kind);
    try {
      if (await job()) {
        setGeneration((n) => n + 1);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } catch (e) {
      setAiError(e instanceof AiError ? e.message : fallback);
    } finally {
      setAiJob(null);
    }
  };

  const requireKey = async () => {
    setAiError(null);
    const key = await getApiKey();
    if (!key) setAiError('Trage zuerst deinen API-Key in den Einstellungen ein.');
    return key;
  };

  /** Zutatenliste als Text ("200 g Nudeln, 1 Zwiebel") per AI in Zutaten mit Nährwerten umwandeln. */
  const addIngredientsFromText = async () => {
    const key = await requireKey();
    if (!key) return;
    await runAi('ingredients', async () => {
      const list = await estimateIngredients(ingredientText, key);
      if (list.length === 0) {
        setAiError('Daraus konnte die AI keine Zutaten lesen.');
        return false;
      }
      mergeItems(await toRecipeItems(list));
      setIngredientText('');
      return true;
    });
  };

  /** Schlägt zum Namen Zutaten, Schritte, Zeit und Portionen vor und ersetzt den bisherigen Inhalt. */
  const suggest = async () => {
    const key = await requireKey();
    if (!key) return;
    await runAi('suggest', async () => {
      const result = await suggestRecipe(name, key);
      const added = await toRecipeItems(result.items);
      if (added.length === 0) {
        setAiError('Zu diesem Namen konnte die AI kein Rezept vorschlagen.');
        return false;
      }
      setItems(added);
      setSteps(result.steps);
      setPrepMinutes(result.prepMinutes);
      setServings(result.servings);
      setCustomTotal(false);
      return true;
    });
  };

  /** Rezept aus Fotos einlesen (Kamera oder Galerie, bei der Galerie bis zu 4 Seiten). Ersetzt den bisherigen Inhalt. */
  const importFromPhoto = async (source: 'camera' | 'library') => {
    const key = await requireKey();
    if (!key) return;
    const permission =
      source === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setAiError('Ohne Zugriff kann die App kein Foto verwenden.');
      return;
    }
    const options: ImagePicker.ImagePickerOptions = {
      mediaTypes: ['images'], quality: 0.6, base64: true, allowsMultipleSelection: source === 'library', selectionLimit: 4,
    };
    const result =
      source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
    if (result.canceled) return;
    const photos: PhotoInput[] = result.assets
      .filter((a) => a.base64)
      .map((a) => ({ base64: a.base64 as string, mimeType: a.mimeType ?? 'image/jpeg' }));
    if (photos.length === 0) return;

    await runAi(
      'photo',
      async () => {
        const recipe = await readRecipeFromPhotos(photos, key);
        const added = await toRecipeItems(recipe.items);
        if (added.length === 0) {
          setAiError('Auf dem Foto wurde kein Rezept erkannt. Versuche ein schärferes Foto der ganzen Seite.');
          return false;
        }
        if (recipe.name) setName(recipe.name);
        setItems(added);
        setSteps(recipe.steps);
        setPrepMinutes(recipe.prepMinutes);
        setServings(recipe.servings);
        setCustomTotal(false);
        return true;
      },
      'Das Einlesen ist fehlgeschlagen.',
    );
  };

  const archive = async () => {
    if (!foodId) return;
    await archiveFood(db, foodId);
    router.dismissAll();
  };

  return {
    name, setName, servings, setServings, items, addItem, removeItem, setGrams,
    customTotal, toggleCustomTotal, totalG, setTotalG, ingredientG, totals,
    steps, setStep, addStep, removeStep, prepMinutes, setPrepMinutes,
    ingredientText, setIngredientText, addIngredientsFromText, suggest, importFromPhoto, aiJob, aiBusy: aiJob !== null, generation, aiError,
    query, setQuery, foods, ready, canSave, save, archive, isEdit: Boolean(id),
  };
}
