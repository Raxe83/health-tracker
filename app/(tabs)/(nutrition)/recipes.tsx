import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { KeyboardForm } from '@/components/ui/KeyboardForm';
import { colors, radius, spacing } from '@/constants/theme';
import { ICONS } from '@/features/quick-actions/icons';
import { speedLabel } from '@/features/nutrition/recipeCalc';
import { listRecipes, type RecipeListEntry } from '@/features/nutrition/recipeRepository';
import { useFocusLoad } from '@/hooks/useFocusLoad';

export default function RecipesScreen() {
  const router = useRouter();
  const db = useSQLiteContext();
  const load = useCallback(() => listRecipes(db), [db]);
  const recipes = useFocusLoad<RecipeListEntry[]>([], load);

  return (
    <KeyboardForm footer={<Button label="Neues Rezept" onPress={() => router.push('/recipe-form')} />}>
      {recipes.length === 0 && (
        <EmptyState
          body="Lege ein Gericht per Hand an, lass es mit AI aus Fotos oder dem Namen erstellen oder speichere eine Mahlzeit aus dem Tag als Gericht."
          icon={ICONS.recipes}
          title="Noch keine Rezepte"
        />
      )}
      {recipes.map((r) => (
        <Pressable
          key={r.id}
          onPress={() => router.push({ pathname: '/recipe', params: { id: String(r.id) } })}
          style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
          <View style={styles.flex}>
            <Text numberOfLines={1} style={styles.name}>{r.name}</Text>
            <Text style={styles.hint}>
              {[r.prepMinutes ? `${r.prepMinutes} Min.` : null, speedLabel(r.prepMinutes), `${r.ingredientCount} Zutaten`]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          </View>
          <Text style={styles.kcal}>{r.kcalPerServing} kcal</Text>
        </Pressable>
      ))}
    </KeyboardForm>
  );
}

const styles = StyleSheet.create({
  hint: { color: colors.textMuted, fontSize: 13, lineHeight: 18 },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 60, padding: spacing.md,
    borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface,
  },
  pressed: { opacity: 0.8 },
  flex: { flex: 1, gap: 2 },
  name: { color: colors.text, fontSize: 16, fontWeight: '600' },
  kcal: { color: colors.text, fontSize: 15, fontWeight: '600' },
});
