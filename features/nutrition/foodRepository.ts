import type { SQLiteDatabase } from 'expo-sqlite';

import type { Food, FoodInput } from './types';

type FoodRow = {
  id: number;
  name: string;
  brand: string | null;
  barcode: string | null;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number | null;
  sugar: number | null;
  salt: number | null;
  serving_g: number | null;
  serving_label: string | null;
  source: 'custom' | 'off';
  recipe_id: number | null;
};

const SELECT_FOOD = 'SELECT f.*, r.id AS recipe_id FROM food f LEFT JOIN recipe r ON r.food_id = f.id';

const toFood = (r: FoodRow): Food => ({
  id: r.id,
  name: r.name,
  brand: r.brand,
  barcode: r.barcode,
  kcal: r.kcal,
  protein: r.protein,
  carbs: r.carbs,
  fat: r.fat,
  fiber: r.fiber,
  sugar: r.sugar,
  salt: r.salt,
  servingG: r.serving_g,
  servingLabel: r.serving_label,
  source: r.source,
  recipeId: r.recipe_id,
});

/** Zuletzt genutzte zuerst, danach alphabetisch. Mit Suchtext wird nach Name und Marke gefiltert. */
export async function listFoods(db: SQLiteDatabase, query: string): Promise<Food[]> {
  const like = `%${query.trim()}%`;
  const rows = await db.getAllAsync<FoodRow>(
    `${SELECT_FOOD} WHERE f.is_active = 1 AND (f.name LIKE ? OR IFNULL(f.brand, '') LIKE ?)
     ORDER BY f.last_used_at IS NULL, f.last_used_at DESC, f.name COLLATE NOCASE LIMIT 100`,
    [like, like],
  );
  return rows.map(toFood);
}

export async function getFood(db: SQLiteDatabase, id: number): Promise<Food | null> {
  const row = await db.getFirstAsync<FoodRow>(`${SELECT_FOOD} WHERE f.id = ?`, [id]);
  return row ? toFood(row) : null;
}

export async function getFoodByBarcode(db: SQLiteDatabase, barcode: string): Promise<Food | null> {
  const row = await db.getFirstAsync<FoodRow>(`${SELECT_FOOD} WHERE f.barcode = ? AND f.is_active = 1`, [barcode]);
  return row ? toFood(row) : null;
}

const values = (f: FoodInput) => [
  f.name,
  f.brand,
  f.barcode,
  f.kcal,
  f.protein,
  f.carbs,
  f.fat,
  f.fiber,
  f.sugar,
  f.salt,
  f.servingG,
  f.servingLabel,
  f.source,
];

/** Legt ein Lebensmittel an und gibt die neue ID zurück. */
export async function createFood(db: SQLiteDatabase, food: FoodInput): Promise<number> {
  const result = await db.runAsync(
    `INSERT INTO food (name, brand, barcode, kcal, protein, carbs, fat, fiber, sugar, salt, serving_g, serving_label, source)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    values(food),
  );
  return result.lastInsertRowId;
}

export async function updateFood(db: SQLiteDatabase, id: number, food: FoodInput): Promise<void> {
  await db.runAsync(
    `UPDATE food SET name = ?, brand = ?, barcode = ?, kcal = ?, protein = ?, carbs = ?, fat = ?,
     fiber = ?, sugar = ?, salt = ?, serving_g = ?, serving_label = ?, source = ? WHERE id = ?`,
    [...values(food), id],
  );
}

export async function setServing(db: SQLiteDatabase, id: number, grams: number | null, label: string | null): Promise<void> {
  await db.runAsync('UPDATE food SET serving_g = ?, serving_label = ? WHERE id = ?', [grams, label, id]);
}

/** Archivieren statt Löschen, damit geloggte Mahlzeiten ihren Bezug behalten. Der Barcode wird frei. */
export async function archiveFood(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('UPDATE food SET is_active = 0, barcode = NULL WHERE id = ?', [id]);
}

export async function touchFood(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync("UPDATE food SET last_used_at = datetime('now') WHERE id = ?", [id]);
}

/** Findet ein aktives Lebensmittel nach Name (ohne Beachtung der Groß-/Kleinschreibung). */
export async function findFoodByName(db: SQLiteDatabase, name: string): Promise<Food | null> {
  const row = await db.getFirstAsync<FoodRow>(
    `${SELECT_FOOD} WHERE f.is_active = 1 AND f.name = ? COLLATE NOCASE LIMIT 1`,
    [name.trim()],
  );
  return row ? toFood(row) : null;
}
