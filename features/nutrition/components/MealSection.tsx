import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated';

import { PressableScale } from '@/components/ui/PressableScale';
import { colors, radius, spacing } from '@/constants/theme';
import { sumMacros } from '../format';
import type { MealEntry, MealType } from '../types';

const symbol = (ios: string, android: string) => ({ ios, android, web: android }) as SymbolViewProps['name'];

/** Jede Mahlzeit hat ein eigenes Symbol, alle in der Akzentfarbe. */
const MEAL_ICON: Record<MealType, SymbolViewProps['name']> = {
  breakfast: symbol('sun.max.fill', 'wb_sunny'),
  lunch: symbol('fork.knife', 'lunch_dining'),
  dinner: symbol('moon.stars.fill', 'dinner_dining'),
  snack: symbol('takeoutbag.and.cup.and.straw.fill', 'cookie'),
};
const ADD = symbol('plus', 'add');

type Props = {
  meal: MealType;
  label: string;
  entries: MealEntry[];
  /** Kalorienziel des Tages, für den Anteil dieser Mahlzeit. */
  goalKcal: number;
  /** Position in der Liste, für das gestaffelte Einblenden. */
  index: number;
  onAdd: () => void;
  onEdit: (entry: MealEntry) => void;
  /** Speichert die Einträge dieser Mahlzeit als Gericht. */
  onSaveRecipe: () => void;
};

/** Eine Mahlzeit des Tages: farbiger Kopf mit Summe und Plus, darunter die Einträge oder ein Platzhalter zum Hinzufügen. */
export function MealSection({ meal, label, entries, goalKcal, index, onAdd, onEdit, onSaveRecipe }: Props) {
  const icon = MEAL_ICON[meal];
  const total = sumMacros(entries);
  const share = goalKcal > 0 ? Math.round((total.kcal / goalKcal) * 100) : 0;
  const empty = entries.length === 0;

  return (
    <Animated.View entering={FadeInDown.delay(80 + index * 70).duration(320)} layout={LinearTransition} style={styles.card}>
      <View style={styles.header}>
        <View style={styles.icon}>
          <SymbolView name={icon} size={20} tintColor={colors.accent} />
        </View>
        <View style={styles.headText}>
          <Text style={styles.title}>{label}</Text>
          <Text style={styles.sub}>
            {empty ? 'Noch nichts eingetragen' : `${Math.round(total.protein)} g Protein · ${share} % vom Tag`}
          </Text>
        </View>
        {!empty && (
          <View style={styles.sum}>
            <Text style={styles.sumValue}>{Math.round(total.kcal)}</Text>
            <Text style={styles.sumUnit}>kcal</Text>
          </View>
        )}
        <PressableScale accessibilityLabel={`${label} hinzufügen`} accessibilityRole="button" onPress={onAdd} scaleTo={0.9} style={styles.add}>
          <SymbolView name={ADD} size={20} tintColor={colors.onAccent} />
        </PressableScale>
      </View>

      {empty ? (
        <Pressable accessibilityRole="button" onPress={onAdd} style={({ pressed }) => [styles.placeholder, pressed && styles.pressed]}>
          <Text style={styles.placeholderText}>Tippen zum Hinzufügen</Text>
        </Pressable>
      ) : (
        <View style={styles.list}>
          {entries.map((entry) => (
            <Animated.View entering={FadeIn.duration(250)} exiting={FadeOut.duration(200)} key={entry.id} layout={LinearTransition}>
              <Pressable
                accessibilityLabel={`${entry.foodName} bearbeiten`}
                accessibilityRole="button"
                onPress={() => onEdit(entry)}
                style={({ pressed }) => [styles.entry, pressed && styles.pressed]}>
                <View style={styles.dot} />
                <View style={styles.entryText}>
                  <Text numberOfLines={1} style={styles.name}>
                    {entry.foodName}
                  </Text>
                  <Text style={styles.meta}>
                    {Math.round(entry.grams)} g · {Math.round(entry.protein)} g Protein
                  </Text>
                </View>
                <Text style={styles.kcal}>{Math.round(entry.kcal)}</Text>
              </Pressable>
            </Animated.View>
          ))}
          {entries.some((e) => e.foodId) && (
            <Pressable accessibilityRole="button" onPress={onSaveRecipe} style={({ pressed }) => [styles.saveRecipe, pressed && styles.pressed]}>
              <Text style={styles.saveRecipeText}>Als Gericht speichern</Text>
            </Pressable>
          )}
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    paddingLeft: spacing.md + 4,
    gap: spacing.sm,
    overflow: 'hidden',
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  icon: { width: 40, height: 40, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accentSoft },
  headText: { flex: 1, gap: 1 },
  title: { color: colors.text, fontSize: 17, fontWeight: '700' },
  sub: { color: colors.textMuted, fontSize: 12 },
  sum: { alignItems: 'flex-end' },
  sumValue: { color: colors.text, fontSize: 18, fontWeight: '800', fontVariant: ['tabular-nums'], lineHeight: 22 },
  sumUnit: { color: colors.textMuted, fontSize: 10, fontWeight: '600' },
  add: { width: 38, height: 38, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accent },
  placeholder: {
    minHeight: 44,
    borderRadius: radius.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderText: { color: colors.textMuted, fontSize: 13 },
  list: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.xs },
  entry: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 50, borderRadius: radius.sm },
  pressed: { opacity: 0.7 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.accent },
  entryText: { flex: 1, gap: 1 },
  name: { color: colors.text, fontSize: 15, fontWeight: '500' },
  meta: { color: colors.textMuted, fontSize: 12 },
  kcal: { color: colors.text, fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums'] },
  saveRecipe: { minHeight: 40, justifyContent: 'center' },
  saveRecipeText: { color: colors.accent, fontSize: 14, fontWeight: '600' },
});
