import { OFF_USER_AGENT } from './constants';
import { parseServing } from './serving';
import type { FoodInput } from './types';

type OffNutriments = Record<string, number | string | undefined>;
type OffResponse = {
  status: number;
  product?: {
    product_name?: string;
    brands?: string;
    serving_quantity?: number | string;
    serving_size?: string;
    nutriments?: OffNutriments;
  };
};

const KJ_PER_KCAL = 4.184;
const TIMEOUT_MS = 8000;

const num = (value: number | string | undefined): number | null => {
  const n = typeof value === 'string' ? parseFloat(value) : value;
  return typeof n === 'number' && Number.isFinite(n) ? n : null;
};

/**
 * Fragt ein Produkt bei Open Food Facts ab. Es wird nur der Barcode gesendet.
 * Liefert null, wenn das Produkt unbekannt ist oder keine Kalorien hat. Wirft bei Netzwerkfehlern.
 */
export async function lookupBarcode(barcode: string): Promise<FoodInput | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const fields = 'product_name,brands,serving_quantity,serving_size,nutriments';
    const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(barcode)}.json?fields=${fields}`;
    const res = await fetch(url, { headers: { 'User-Agent': OFF_USER_AGENT }, signal: controller.signal });
    if (!res.ok) return null;
    const data = (await res.json()) as OffResponse;
    const product = data.status === 1 ? data.product : undefined;
    const n = product?.nutriments;
    if (!product || !n) return null;

    const kj = num(n['energy_100g']);
    const kcal = num(n['energy-kcal_100g']) ?? (kj !== null ? Math.round(kj / KJ_PER_KCAL) : null);
    if (kcal === null) return null;
    const serving = parseServing(product.serving_size, num(product.serving_quantity));

    return {
      name: product.product_name?.trim() || 'Unbenanntes Produkt',
      brand: product.brands?.split(',')[0]?.trim() || null,
      barcode,
      kcal,
      protein: num(n['proteins_100g']) ?? 0,
      carbs: num(n['carbohydrates_100g']) ?? 0,
      fat: num(n['fat_100g']) ?? 0,
      fiber: num(n['fiber_100g']),
      sugar: num(n['sugars_100g']),
      salt: num(n['salt_100g']),
      servingG: serving.grams,
      servingLabel: serving.label,
      source: 'off',
    };
  } finally {
    clearTimeout(timer);
  }
}
