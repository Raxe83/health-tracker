import type { Macros, MealType } from './types';

const pad = (n: number) => String(n).padStart(2, '0');

/** Lokales Datum als YYYY-MM-DD (nicht UTC, damit der Tag um Mitternacht lokal wechselt). */
export function dayKey(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function shiftDay(key: string, delta: number): string {
  const [y, m, d] = key.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d + delta));
}

export function dayLabel(key: string): string {
  const today = dayKey();
  if (key === today) return 'Heute';
  if (key === shiftDay(today, -1)) return 'Gestern';
  if (key === shiftDay(today, 1)) return 'Morgen';
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' });
}

export const round1 = (n: number) => Math.round(n * 10) / 10;

/** Nährwerte für eine Menge in Gramm aus Werten pro 100 g. */
export function scaleMacros(per100: Macros, grams: number): Macros {
  const f = grams / 100;
  return {
    kcal: Math.round(per100.kcal * f),
    protein: round1(per100.protein * f),
    carbs: round1(per100.carbs * f),
    fat: round1(per100.fat * f),
  };
}

export function sumMacros(items: Macros[]): Macros {
  const total = items.reduce(
    (acc, m) => ({
      kcal: acc.kcal + m.kcal,
      protein: acc.protein + m.protein,
      carbs: acc.carbs + m.carbs,
      fat: acc.fat + m.fat,
    }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0 },
  );
  return { kcal: Math.round(total.kcal), protein: round1(total.protein), carbs: round1(total.carbs), fat: round1(total.fat) };
}

/** Eingabetext mit Komma oder Punkt in eine Zahl umwandeln, leer ergibt null. */
export function parseNumber(text: string): number | null {
  const n = parseFloat(text.replace(',', '.'));
  return Number.isFinite(n) && n >= 0 ? n : null;
}

const MEAL_KEYS: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack'];

/** Mahlzeit passend zur Uhrzeit, wenn keine vorgegeben ist. */
export function defaultMeal(date: Date = new Date()): MealType {
  const h = date.getHours();
  if (h < 10) return 'breakfast';
  if (h < 15) return 'lunch';
  if (h < 21) return 'dinner';
  return 'snack';
}

export function asMeal(value: string | undefined): MealType {
  return MEAL_KEYS.includes(value as MealType) ? (value as MealType) : defaultMeal();
}
