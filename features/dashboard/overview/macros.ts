import { type SymbolViewProps } from 'expo-symbols';
import { useEffect } from 'react';
import { Easing, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { ampel, colors } from '@/constants/theme';
import { MACRO_COLORS } from '@/features/nutrition/constants';
import type { Macros } from '@/features/nutrition/types';

const symbol = (ios: string, android: string) => ({ ios, android, web: android }) as SymbolViewProps['name'];

/** Die beiden Werte, die "Dein Tag" zeigt, mit Farbe und Symbol. */
export const MACRO_KINDS = {
  kcal: { name: 'Kalorien', unit: 'kcal', color: colors.accent, icon: symbol('flame.fill', 'local_fire_department') },
  protein: { name: 'Protein', unit: 'g', color: MACRO_COLORS.protein, icon: symbol('fish.fill', 'egg_alt') },
} as const;

export type Kind = keyof typeof MACRO_KINDS;

export const ratioOf = (eaten: Macros, goal: Macros, kind: Kind) => (goal[kind] > 0 ? Math.min(eaten[kind] / goal[kind], 1) : 0);

/** Nur zu viele Kalorien sind ein Warnsignal, beim Protein nicht. */
const isOver = (eaten: Macros, goal: Macros, kind: Kind) => kind === 'kcal' && goal.kcal > 0 && eaten.kcal > goal.kcal;

export const colorOf = (eaten: Macros, goal: Macros, kind: Kind) => (isOver(eaten, goal, kind) ? ampel.bad : MACRO_KINDS[kind].color);

/** Füllstand, der beim Erscheinen und bei jeder Änderung weich auf den Wert läuft. */
export function useFill(ratio: number, delay = 0) {
  const shown = useSharedValue(0);
  useEffect(() => {
    shown.set(withDelay(delay, withTiming(ratio, { duration: 900, easing: Easing.out(Easing.cubic) })));
  }, [ratio, delay, shown]);
  return shown;
}
