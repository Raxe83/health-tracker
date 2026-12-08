import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { colors, spacing } from '@/constants/theme';
import { sumMacros } from '../format';
import type { MealEntry } from '../types';

type Props = {
  label: string;
  entries: MealEntry[];
  onAdd: () => void;
  onEdit: (entry: MealEntry) => void;
  /** Speichert die Einträge dieser Mahlzeit als Gericht. */
  onSaveRecipe: () => void;
};

/** Eine Mahlzeit des Tages mit ihren Einträgen und Plus-Button. */
export function MealSection({ label, entries, onAdd, onEdit, onSaveRecipe }: Props) {
  const total = sumMacros(entries);

  return (
    <Card>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>{label}</Text>
          <Text style={styles.sum}>{entries.length > 0 ? `${total.kcal} kcal · ${total.protein} g Protein` : 'Noch nichts'}</Text>
        </View>
        <Pressable accessibilityLabel={`${label} hinzufügen`} onPress={onAdd} style={styles.add}>
          <Text style={styles.addText}>+</Text>
        </Pressable>
      </View>
      {entries.map((entry) => (
        <Pressable key={entry.id} onPress={() => onEdit(entry)} style={styles.entry}>
          <View style={styles.flex}>
            <Text numberOfLines={1} style={styles.name}>
              {entry.foodName}
            </Text>
            <Text style={styles.meta}>{Math.round(entry.grams)} g</Text>
          </View>
          <Text style={styles.kcal}>{entry.kcal} kcal</Text>
        </Pressable>
      ))}
      {entries.some((e) => e.foodId) && (
        <Pressable onPress={onSaveRecipe} style={styles.saveRecipe}>
          <Text style={styles.saveRecipeText}>Als Gericht speichern</Text>
        </Pressable>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { color: colors.text, fontSize: 17, fontWeight: '600' },
  sum: { color: colors.textMuted, fontSize: 13 },
  add: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addText: { color: colors.onAccent, fontSize: 26, fontWeight: '600', lineHeight: 30 },
  saveRecipe: { minHeight: 40, justifyContent: 'center' },
  saveRecipeText: { color: colors.accent, fontSize: 14, fontWeight: '500' },
  entry: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 44 },
  flex: { flex: 1 },
  name: { color: colors.text, fontSize: 15 },
  meta: { color: colors.textMuted, fontSize: 12 },
  kcal: { color: colors.text, fontSize: 14, fontWeight: '500' },
});
