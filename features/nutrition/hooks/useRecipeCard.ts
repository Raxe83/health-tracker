import * as Haptics from 'expo-haptics';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import { getApiKey } from '@/features/settings/apiKey';
import { AiError, estimateRecipeNutrition, type RecipeCheck } from '../aiMeal';
import { calculateRecipe } from '../recipeCalc';
import { getRecipe, setAllHave, setItemHave } from '../recipeRepository';
import type { Recipe } from '../types';

/** Rezeptkarte: Zutaten abhaken, Portionen umrechnen und die Nährwerte per AI gegenprüfen. */
export function useRecipeCard(id: number) {
  const db = useSQLiteContext();
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [portions, setPortions] = useState<number | null>(null);
  const [check, setCheck] = useState<RecipeCheck | null>(null);
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getRecipe(db, id).then((loaded) => {
        if (!active) return;
        setRecipe(loaded);
        // Die gewählte Portionszahl bleibt beim Zurückkehren erhalten, sonst gilt die des Rezepts.
        setPortions((current) => current ?? loaded?.servings ?? 1);
        setCheck(null);
      });
      return () => {
        active = false;
      };
    }, [db, id]),
  );

  const toggle = (foodId: number) => {
    if (!recipe) return;
    const item = recipe.items.find((i) => i.food.id === foodId);
    if (!item) return;
    const have = !item.have;
    setRecipe({ ...recipe, items: recipe.items.map((i) => (i.food.id === foodId ? { ...i, have } : i)) });
    setItemHave(db, recipe.id, foodId, have);
  };

  const setAll = (have: boolean) => {
    if (!recipe) return;
    setRecipe({ ...recipe, items: recipe.items.map((i) => ({ ...i, have })) });
    setAllHave(db, recipe.id, have);
  };

  const totals = recipe ? calculateRecipe(recipe.items, recipe.servings, recipe.totalG) : null;

  /** Fragt die AI unabhängig nach den Nährwerten pro Portion und legt sie neben die berechneten Werte. */
  const runCheck = async () => {
    if (!recipe) return;
    setCheckError(null);
    const key = await getApiKey();
    if (!key) {
      setCheckError('Trage zuerst deinen API-Key in den Einstellungen ein.');
      return;
    }
    const list = recipe.items.map((i) => `${Math.round(i.grams)} g ${i.food.name}`).join(', ');
    const description = `${recipe.name}, ${recipe.servings} Portionen. Zutaten gesamt: ${list}.`;
    setChecking(true);
    try {
      setCheck(await estimateRecipeNutrition(description, key));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      setCheckError(e instanceof AiError ? e.message : 'Die Schätzung ist fehlgeschlagen.');
    } finally {
      setChecking(false);
    }
  };

  return { recipe, totals, portions, setPortions, toggle, setAll, check, checking, checkError, runCheck };
}
