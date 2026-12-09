import type { SQLiteDatabase } from 'expo-sqlite';

import { touchFood } from './foodRepository';
import { scaleMacros } from './format';
import type { Food, MealEntry, MealType } from './types';

type MealRow = {
  id: number;
  food_id: number | null;
  food_name: string;
  day: string;
  meal: MealType;
  grams: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
};

const toEntry = (r: MealRow): MealEntry => ({
  id: r.id,
  foodId: r.food_id,
  foodName: r.food_name,
  day: r.day,
  meal: r.meal,
  grams: r.grams,
  kcal: r.kcal,
  protein: r.protein,
  carbs: r.carbs,
  fat: r.fat,
});

export async function listMealsForDay(db: SQLiteDatabase, day: string): Promise<MealEntry[]> {
  const rows = await db.getAllAsync<MealRow>('SELECT * FROM meal_entry WHERE day = ? ORDER BY id', [day]);
  return rows.map(toEntry);
}

/** Summe der Kalorien je Tag im Zeitraum (Tage als YYYY-MM-DD, beide Grenzen inklusive). Tage ohne Einträge fehlen. */
export async function kcalByDay(db: SQLiteDatabase, from: string, to: string): Promise<Record<string, number>> {
  const rows = await db.getAllAsync<{ day: string; kcal: number }>(
    'SELECT day, SUM(kcal) AS kcal FROM meal_entry WHERE day BETWEEN ? AND ? GROUP BY day',
    [from, to],
  );
  return Object.fromEntries(rows.map((r) => [r.day, r.kcal]));
}

export async function getMealEntry(db: SQLiteDatabase, id: number): Promise<MealEntry | null> {
  const row = await db.getFirstAsync<MealRow>('SELECT * FROM meal_entry WHERE id = ?', [id]);
  return row ? toEntry(row) : null;
}

export async function addMeal(
  db: SQLiteDatabase,
  food: Food,
  meal: MealType,
  day: string,
  grams: number,
): Promise<void> {
  const m = scaleMacros(food, grams);
  await db.runAsync(
    `INSERT INTO meal_entry (food_id, food_name, day, meal, grams, kcal, protein, carbs, fat)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [food.id, food.name, day, meal, grams, m.kcal, m.protein, m.carbs, m.fat],
  );
  await touchFood(db, food.id);
}

/** Ändert Menge und Mahlzeit. Nährwerte werden proportional aus dem gespeicherten Snapshot berechnet. */
export async function updateMeal(
  db: SQLiteDatabase,
  entry: MealEntry,
  grams: number,
  meal: MealType,
): Promise<void> {
  const ratio = entry.grams > 0 ? grams / entry.grams : 1;
  const m = scaleMacros(
    { kcal: entry.kcal * ratio, protein: entry.protein * ratio, carbs: entry.carbs * ratio, fat: entry.fat * ratio },
    100,
  );
  await db.runAsync(
    'UPDATE meal_entry SET grams = ?, meal = ?, kcal = ?, protein = ?, carbs = ?, fat = ? WHERE id = ?',
    [grams, meal, m.kcal, m.protein, m.carbs, m.fat, entry.id],
  );
}

export async function deleteMeal(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM meal_entry WHERE id = ?', [id]);
}
