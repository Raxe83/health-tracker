import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '@/constants/theme';
import type { Food } from '../types';

export function FoodRow({ food, onPress }: { food: Food; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <View style={styles.flex}>
        <Text numberOfLines={1} style={styles.name}>
          {food.name}
        </Text>
        <Text numberOfLines={1} style={styles.meta}>
          {food.recipeId ? 'Gericht · ' : ''}
          {food.brand ? `${food.brand} · ` : ''}
          {food.protein} g Protein
        </Text>
      </View>
      <Text style={styles.kcal}>{Math.round(food.kcal)} kcal</Text>
      <Text style={styles.per}>/100 g</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 56,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pressed: { opacity: 0.8 },
  flex: { flex: 1 },
  name: { color: colors.text, fontSize: 16, fontWeight: '500' },
  meta: { color: colors.textMuted, fontSize: 13 },
  kcal: { color: colors.text, fontSize: 15, fontWeight: '600' },
  per: { color: colors.textMuted, fontSize: 11 },
});
