import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import { getApiKey } from '@/features/settings/apiKey';
import { AiError, estimateFromText } from '../aiMeal';
import { archiveFood, createFood, getFood, updateFood } from '../foodRepository';
import { parseNumber } from '../format';
import type { FoodInput } from '../types';
import { toast } from '@/features/feedback/feedback';

type Fields = {
  name: string;
  brand: string;
  kcal: string;
  protein: string;
  carbs: string;
  fat: string;
  fiber: string;
  sugar: string;
  salt: string;
  servingG: string;
  servingLabel: string;
};

const EMPTY: Fields = { name: '', brand: '', kcal: '', protein: '', carbs: '', fat: '', fiber: '', sugar: '', salt: '', servingG: '', servingLabel: '' };
const text = (n: number | null) => (n === null ? '' : String(n));

type Options = { id?: number; barcode?: string; meal?: string; day?: string; name?: string };

/** Formular für ein Lebensmittel. Nach dem Anlegen geht es direkt weiter zur Mengenerfassung. */
export function useFoodForm({ id, barcode, meal, day, name }: Options) {
  const db = useSQLiteContext();
  const router = useRouter();
  const [fields, setFields] = useState<Fields>({ ...EMPTY, name: name ?? '' });
  const [stored, setStored] = useState<{ barcode: string | null; source: 'custom' | 'off' }>({
    barcode: barcode ?? null,
    source: 'custom',
  });
  const [ready, setReady] = useState(!id);

  useEffect(() => {
    if (!id) return;
    let active = true;
    getFood(db, id).then((food) => {
      if (!food || !active) return;
      setFields({
        name: food.name,
        brand: food.brand ?? '',
        kcal: String(food.kcal),
        protein: String(food.protein),
        carbs: String(food.carbs),
        fat: String(food.fat),
        fiber: text(food.fiber),
        sugar: text(food.sugar),
        salt: text(food.salt),
        servingG: text(food.servingG),
        servingLabel: food.servingLabel ?? '',
      });
      setStored({ barcode: food.barcode, source: food.source });
      setReady(true);
    });
    return () => {
      active = false;
    };
  }, [db, id]);

  const [estimating, setEstimating] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiNote, setAiNote] = useState<string | null>(null);
  /** Zählt die AI-Ergebnisse, damit die Nährwerte bei jedem neu einblenden. */
  const [generation, setGeneration] = useState(0);

  /** Schätzt Nährwerte pro 100 g und die Portion aus dem Namensfeld, z. B. "Banane, 1 Stück". */
  const estimate = async () => {
    const description = fields.name.trim();
    if (!description) return;
    setAiError(null);
    setAiNote(null);
    const key = await getApiKey();
    if (!key) {
      setAiError('Trage zuerst deinen API-Key in den Einstellungen ein.');
      return;
    }
    setEstimating(true);
    try {
      const item = await estimateFromText(description, key);
      if (!item) {
        setAiError('Daraus konnte die AI keine Nährwerte schätzen.');
        return;
      }
      setFields((f) => ({
        ...f,
        name: item.name,
        kcal: String(item.kcal),
        protein: String(item.protein),
        carbs: String(item.carbs),
        fat: String(item.fat),
        servingG: String(item.grams),
      }));
      setAiNote(`Geschätzt für ${item.grams} g. Prüfe die Werte und korrigiere sie bei Bedarf.`);
      setGeneration((n) => n + 1);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      setAiError(e instanceof AiError ? e.message : 'Die Schätzung ist fehlgeschlagen.');
    } finally {
      setEstimating(false);
    }
  };

  const set = (key: keyof Fields) => (value: string) => setFields((f) => ({ ...f, [key]: value }));
  const kcal = parseNumber(fields.kcal);
  const canSave = fields.name.trim().length > 0 && kcal !== null;

  const save = async () => {
    if (!canSave || kcal === null) return;
    const input: FoodInput = {
      name: fields.name.trim(),
      brand: fields.brand.trim() || null,
      barcode: stored.barcode,
      kcal,
      protein: parseNumber(fields.protein) ?? 0,
      carbs: parseNumber(fields.carbs) ?? 0,
      fat: parseNumber(fields.fat) ?? 0,
      fiber: parseNumber(fields.fiber),
      sugar: parseNumber(fields.sugar),
      salt: parseNumber(fields.salt),
      servingG: parseNumber(fields.servingG),
      servingLabel: fields.servingLabel.trim() || null,
      source: stored.source,
    };
    if (id) {
      await updateFood(db, id, input);
      toast.success('Lebensmittel gespeichert');
      router.back();
      return;
    }
    const newId = await createFood(db, input);
    router.replace({ pathname: '/meal-add', params: { foodId: String(newId), meal, day } });
  };

  const archive = async () => {
    if (!id) return;
    await archiveFood(db, id);
    router.dismissAll();
  };

  return { fields, set, ready, estimate, estimating, generation, aiError, aiNote, canSave, save, archive, isEdit: Boolean(id), barcode: stored.barcode };
}
