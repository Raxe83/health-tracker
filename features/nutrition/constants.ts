import type { GoalKind, MealType, Macros } from './types';

export const MACRO_COLORS = { protein: '#60A5FA', carbs: '#FACC15', fat: '#FB923C' } as const;

export const MEALS: { key: MealType; label: string }[] = [
  { key: 'breakfast', label: 'Frühstück' },
  { key: 'lunch', label: 'Mittag' },
  { key: 'dinner', label: 'Abend' },
  { key: 'snack', label: 'Snacks' },
];

export const ACTIVITY_LEVELS: { factor: number; label: string }[] = [
  { factor: 1.2, label: 'Kaum Bewegung' },
  { factor: 1.375, label: 'Leicht (1 bis 3 Einheiten)' },
  { factor: 1.55, label: 'Moderat (3 bis 5 Einheiten)' },
  { factor: 1.725, label: 'Hoch (6 bis 7 Einheiten)' },
];

export const GOAL_KINDS: { key: GoalKind; label: string }[] = [
  { key: 'cut', label: 'Abnehmen' },
  { key: 'maintain', label: 'Halten' },
  { key: 'bulk', label: 'Aufbauen' },
];

export const DEFAULT_GOAL: Macros = { kcal: 2500, protein: 150, carbs: 280, fat: 80 };

/** Open Food Facts verlangt einen aussagekräftigen User-Agent ohne persönliche Daten. */
export const OFF_USER_AGENT = 'HealthTracker/1.0 (personal use)';
