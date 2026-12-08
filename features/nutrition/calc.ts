import type { Macros, NutritionProfile } from './types';

const KCAL_ADJUST = { cut: -500, maintain: 0, bulk: 300 } as const;
const PROTEIN_PER_KG = { cut: 2.0, maintain: 1.8, bulk: 1.8 } as const;
const FAT_SHARE = 0.25;

/** Grundumsatz nach Mifflin-St Jeor. */
export function basalMetabolicRate(p: NutritionProfile): number {
  const base = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age;
  return p.sex === 'm' ? base + 5 : base - 161;
}

/**
 * Tagesziel aus Profil: Kalorien aus Gesamtumsatz plus Zielanpassung,
 * Protein pro kg Körpergewicht, Fett als Kalorienanteil, Rest Kohlenhydrate.
 * Richtwert, keine medizinische Empfehlung.
 */
export function calculateGoal(p: NutritionProfile): Macros {
  const kcal = Math.round((basalMetabolicRate(p) * p.activity + KCAL_ADJUST[p.goal]) / 10) * 10;
  const protein = Math.round(p.weightKg * PROTEIN_PER_KG[p.goal]);
  const fat = Math.round((kcal * FAT_SHARE) / 9);
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { kcal, protein, carbs, fat };
}
