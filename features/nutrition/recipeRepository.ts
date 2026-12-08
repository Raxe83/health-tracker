import type { SQLiteDatabase } from 'expo-sqlite';

import { getFood } from './foodRepository';
import { calculateRecipe } from './recipeCalc';
import type { Recipe, RecipeItem } from './types';

type RecipeRow = {
  id: number;
  food_id: number;
  servings: number;
  total_g: number | null;
  steps: string;
  prep_minutes: number | null;
};
type ItemRow = { food_id: number; grams: number; have: number };

export type RecipeDraft = {
  name: string;
  servings: number;
  totalG: number | null;
  items: RecipeItem[];
  steps: string[];
  prepMinutes: number | null;
};

export function parseSteps(value: string): string[] {
  try {
    const list: unknown = JSON.parse(value);
    return Array.isArray(list) ? list.filter((s): s is string => typeof s === 'string' && s.trim().length > 0) : [];
  } catch {
    return [];
  }
}

export async function getRecipe(db: SQLiteDatabase, id: number): Promise<Recipe | null> {
  const row = await db.getFirstAsync<RecipeRow>('SELECT * FROM recipe WHERE id = ?', [id]);
  if (!row) return null;
  const food = await getFood(db, row.food_id);
  if (!food) return null;
  const itemRows = await db.getAllAsync<ItemRow>('SELECT food_id, grams, have FROM recipe_item WHERE recipe_id = ? ORDER BY id', [id]);
  const items: RecipeItem[] = [];
  for (const r of itemRows) {
    const ingredient = await getFood(db, r.food_id);
    if (ingredient) items.push({ food: ingredient, grams: r.grams, have: r.have === 1 });
  }
  return {
    id: row.id, foodId: row.food_id, name: food.name, servings: row.servings, totalG: row.total_g, items,
    steps: parseSteps(row.steps), prepMinutes: row.prep_minutes,
  };
}

/**
 * Speichert ein Rezept und hält das zugehörige Lebensmittel (Werte pro 100 g, Portionsgröße) synchron.
 * Alte Einträge im Tagebuch behalten ihre Nährwerte, nur neue Einträge nutzen die aktualisierten.
 */
export async function saveRecipe(db: SQLiteDatabase, draft: RecipeDraft, id?: number): Promise<number> {
  const t = calculateRecipe(draft.items, draft.servings, draft.totalG);
  const foodValues = [draft.name, t.per100.kcal, t.per100.protein, t.per100.carbs, t.per100.fat, t.servingG];
  let recipeId = id ?? 0;
  const steps = JSON.stringify(draft.steps.map((x) => x.trim()).filter(Boolean));

  await db.withExclusiveTransactionAsync(async (tx) => {
    if (id) {
      const row = await tx.getFirstAsync<RecipeRow>('SELECT * FROM recipe WHERE id = ?', [id]);
      if (!row) throw new Error('Rezept nicht gefunden');
      await tx.runAsync('UPDATE food SET name = ?, kcal = ?, protein = ?, carbs = ?, fat = ?, serving_g = ? WHERE id = ?', [...foodValues, row.food_id]);
      await tx.runAsync('UPDATE recipe SET servings = ?, total_g = ?, steps = ?, prep_minutes = ? WHERE id = ?', [
        draft.servings, draft.totalG, steps, draft.prepMinutes, id,
      ]);
      await tx.runAsync('DELETE FROM recipe_item WHERE recipe_id = ?', [id]);
    } else {
      const food = await tx.runAsync(
        "INSERT INTO food (name, kcal, protein, carbs, fat, serving_g, source) VALUES (?, ?, ?, ?, ?, ?, 'custom')",
        foodValues,
      );
      const recipe = await tx.runAsync(
        'INSERT INTO recipe (food_id, servings, total_g, steps, prep_minutes) VALUES (?, ?, ?, ?, ?)',
        [food.lastInsertRowId, draft.servings, draft.totalG, steps, draft.prepMinutes],
      );
      recipeId = recipe.lastInsertRowId;
    }
    for (const item of draft.items) {
      await tx.runAsync('INSERT INTO recipe_item (recipe_id, food_id, grams, have) VALUES (?, ?, ?, ?)', [
        recipeId, item.food.id, item.grams, item.have ? 1 : 0,
      ]);
    }
  });
  return recipeId;
}

/** Hakt eine Zutat auf der Rezeptkarte ab oder wieder ab. */
export async function setItemHave(db: SQLiteDatabase, recipeId: number, foodId: number, have: boolean): Promise<void> {
  await db.runAsync('UPDATE recipe_item SET have = ? WHERE recipe_id = ? AND food_id = ?', [have ? 1 : 0, recipeId, foodId]);
}

export async function setAllHave(db: SQLiteDatabase, recipeId: number, have: boolean): Promise<void> {
  await db.runAsync('UPDATE recipe_item SET have = ? WHERE recipe_id = ?', [have ? 1 : 0, recipeId]);
}

export type RecipeListEntry = {
  id: number;
  name: string;
  prepMinutes: number | null;
  ingredientCount: number;
  kcalPerServing: number;
};

/** Alle nicht archivierten Rezepte für die Übersicht. */
export async function listRecipes(db: SQLiteDatabase): Promise<RecipeListEntry[]> {
  const rows = await db.getAllAsync<{
    id: number; name: string; prep_minutes: number | null; n: number; kcal: number; serving_g: number | null;
  }>(
    `SELECT r.id, f.name, r.prep_minutes, f.kcal, f.serving_g,
            (SELECT COUNT(*) FROM recipe_item i WHERE i.recipe_id = r.id) AS n
     FROM recipe r JOIN food f ON f.id = r.food_id
     WHERE f.is_active = 1 ORDER BY f.name COLLATE NOCASE`,
  );
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    prepMinutes: r.prep_minutes,
    ingredientCount: r.n,
    kcalPerServing: Math.round((r.kcal * (r.serving_g ?? 100)) / 100),
  }));
}
