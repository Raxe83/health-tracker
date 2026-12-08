import { round1, scaleMacros, sumMacros } from './format';
import type { Macros, RecipeItem } from './types';

export type RecipeTotals = {
  /** Nährwerte aller Zutaten zusammen. */
  total: Macros;
  /** Gewicht, auf das sich die Werte pro 100 g beziehen. */
  weightG: number;
  per100: Macros;
  perServing: Macros;
  servingG: number;
};

/**
 * Rechnet ein Rezept auf Nährwerte pro 100 g und pro Portion um.
 * Fertiggewicht (nach dem Kochen) ist optional, sonst zählt die Summe der Zutaten.
 */
export function calculateRecipe(items: RecipeItem[], servings: number, totalG: number | null): RecipeTotals {
  const total = sumMacros(items.map((i) => scaleMacros(i.food, i.grams)));
  const ingredientG = items.reduce((sum, i) => sum + i.grams, 0);
  const weightG = totalG && totalG > 0 ? totalG : ingredientG;
  const safeServings = servings > 0 ? servings : 1;
  const factor = weightG > 0 ? 100 / weightG : 0;
  const per100: Macros = {
    kcal: Math.round(total.kcal * factor),
    protein: round1(total.protein * factor),
    carbs: round1(total.carbs * factor),
    fat: round1(total.fat * factor),
  };
  const perServing: Macros = {
    kcal: Math.round(total.kcal / safeServings),
    protein: round1(total.protein / safeServings),
    carbs: round1(total.carbs / safeServings),
    fat: round1(total.fat / safeServings),
  };
  return { total, weightG, per100, perServing, servingG: round1(weightG / safeServings) };
}

/** Einordnung der Gesamtzeit für die Rezeptkarte. */
export function speedLabel(minutes: number | null): string | null {
  if (minutes === null || minutes <= 0) return null;
  if (minutes <= 20) return 'Schnell gemacht';
  if (minutes <= 45) return 'Normaler Aufwand';
  return 'Aufwendig';
}
