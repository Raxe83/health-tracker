export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export type Macros = { kcal: number; protein: number; carbs: number; fat: number };

/** Nährwerte pro 100 g. */
export type Food = Macros & {
  id: number;
  name: string;
  brand: string | null;
  barcode: string | null;
  fiber: number | null;
  sugar: number | null;
  salt: number | null;
  /** Gewicht einer Portion, z. B. einer Scheibe. */
  servingG: number | null;
  /** Name der Portion in der Einzahl, null heißt "Portion". */
  servingLabel: string | null;
  source: 'custom' | 'off';
  /** Gesetzt, wenn das Lebensmittel ein Rezept (Gericht) ist. */
  recipeId: number | null;
};

export type FoodInput = Omit<Food, 'id' | 'recipeId'>;

export type RecipeItem = { food: Food; grams: number; /** Auf der Rezeptkarte abgehakt: ist schon im Haus. */ have?: boolean };

export type Recipe = {
  id: number;
  foodId: number;
  name: string;
  servings: number;
  /** Fertiggewicht nach dem Kochen, null bedeutet Summe der Zutaten. */
  totalG: number | null;
  items: RecipeItem[];
  /** Zubereitungsschritte in Reihenfolge. */
  steps: string[];
  prepMinutes: number | null;
};

/** Eine geloggte Menge. Nährwerte sind ein Snapshot, spätere Änderungen am Lebensmittel ändern den Verlauf nicht. */
export type MealEntry = Macros & {
  id: number;
  foodId: number | null;
  foodName: string;
  day: string;
  meal: MealType;
  grams: number;
};

export type Sex = 'm' | 'f';
export type GoalKind = 'cut' | 'maintain' | 'bulk';

export type NutritionProfile = {
  weightKg: number;
  heightCm: number;
  age: number;
  sex: Sex;
  /** Aktivitätsfaktor, z. B. 1.55. */
  activity: number;
  goal: GoalKind;
};
