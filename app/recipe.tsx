import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Button } from '@/components/ui/Button';
import { Card, SectionTitle } from '@/components/ui/Card';
import { NumberField } from '@/components/ui/NumberField';
import { ampel, colors, radius, spacing } from '@/constants/theme';
import { AiThinking } from '@/features/ai/AiThinking';
import { useRecipeCard } from '@/features/nutrition/hooks/useRecipeCard';
import { speedLabel } from '@/features/nutrition/recipeCalc';

const THINKING = ['Lese Zutaten und Mengen', 'Schätze das fertige Gericht', 'Teile auf eine Portion auf', 'Vergleiche mit deinen Werten'];

const fmt = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');
const grams = (n: number) => (n >= 1000 ? `${fmt(n / 1000)} kg` : `${Math.round(n)} g`);

export default function RecipeCardScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const card = useRecipeCard(Number(id));
  const { recipe, totals } = card;
  if (!recipe || !totals) return null;

  const factor = (card.portions ?? recipe.servings) / recipe.servings;
  const haveCount = recipe.items.filter((i) => i.have).length;
  const speed = speedLabel(recipe.prepMinutes);
  const diff = card.check ? card.check.kcal - totals.perServing.kcal : 0;

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: recipe.name }} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.tags}>
          {recipe.prepMinutes !== null && <Tag text={`${recipe.prepMinutes} Min.`} />}
          {speed && <Tag highlight={recipe.prepMinutes !== null && recipe.prepMinutes <= 20} text={speed} />}
          <Tag text={`${fmt(recipe.servings)} Portionen`} />
        </View>

        <Card>
          <SectionTitle>Nährwerte pro Portion</SectionTitle>
          <Text style={styles.kcal}>{totals.perServing.kcal} kcal</Text>
          <View style={styles.macros}>
            <Macro label="Protein" value={totals.perServing.protein} />
            <Macro label="Kohlenhydrate" value={totals.perServing.carbs} />
            <Macro label="Fett" value={totals.perServing.fat} />
          </View>
          <Text style={styles.hint}>
            Eine Portion wiegt etwa {Math.round(totals.servingG)} g. Pro 100 g: {totals.per100.kcal} kcal.
          </Text>
          <Button
            disabled={card.checking}
            label={card.check ? 'Erneut mit AI prüfen' : 'Nährwerte mit AI prüfen'}
            onPress={card.runCheck}
            variant="secondary"
          />
          {card.check && (
            <Animated.View entering={FadeInDown.duration(350)} key={card.check.kcal} style={styles.check}>
              <Text style={styles.checkTitle}>AI-Schätzung pro Portion</Text>
              <Text style={styles.text}>
                {card.check.kcal} kcal, {fmt(card.check.protein)} g Protein, {fmt(card.check.carbs)} g KH, {fmt(card.check.fat)} g Fett
              </Text>
              <Text style={styles.hint}>
                {Math.abs(diff) <= 50
                  ? 'Passt gut zu deinen berechneten Werten.'
                  : `Abweichung von ${diff > 0 ? '+' : ''}${diff} kcal. Prüfe die Mengen der Zutaten.`}
              </Text>
            </Animated.View>
          )}
          {card.checkError && <Text style={styles.error}>{card.checkError}</Text>}
        </Card>

        <Card>
          <SectionTitle>Das brauchst du</SectionTitle>
          <NumberField label="Portionen" min={1} onChange={card.setPortions} unit="Stk." value={card.portions} />
          <Text style={styles.hint}>
            {haveCount} von {recipe.items.length} Zutaten vorhanden. Hak ab, was du schon hast.
          </Text>
          {recipe.items.map((item) => (
            <Pressable
              accessibilityLabel={`${item.food.name}: ${item.have ? 'vorhanden' : 'fehlt'}`}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: Boolean(item.have) }}
              key={item.food.id}
              onPress={() => card.toggle(item.food.id)}
              style={styles.ingredient}>
              <View style={[styles.box, item.have && styles.boxOn]}>{item.have && <Text style={styles.tick}>✓</Text>}</View>
              <Text numberOfLines={2} style={[styles.ingredientName, item.have && styles.done]}>{item.food.name}</Text>
              <Text style={[styles.amount, item.have && styles.done]}>{grams(item.grams * factor)}</Text>
            </Pressable>
          ))}
          <View style={styles.row}>
            <View style={styles.flex}>
              <Button label="Alles vorhanden" onPress={() => card.setAll(true)} variant="secondary" />
            </View>
            <View style={styles.flex}>
              <Button label="Zurücksetzen" onPress={() => card.setAll(false)} variant="secondary" />
            </View>
          </View>
        </Card>

        <Card>
          <SectionTitle>So geht es</SectionTitle>
          {recipe.steps.length === 0 && (
            <Text style={styles.hint}>Noch keine Schritte. Ergänze sie über Bearbeiten, oder lass sie dir dort von der AI vorschlagen.</Text>
          )}
          {recipe.steps.map((step, index) => (
            <View key={index} style={styles.step}>
              <Text style={styles.stepNumber}>{index + 1}</Text>
              <Text style={styles.stepText}>{step}</Text>
            </View>
          ))}
        </Card>

        <Button
          label="Als Mahlzeit erfassen"
          onPress={() => router.push({ pathname: '/meal-add', params: { foodId: String(recipe.foodId) } })}
        />
        <Button
          label="Rezept bearbeiten"
          onPress={() => router.push({ pathname: '/recipe-form', params: { id: String(recipe.id) } })}
          variant="secondary"
        />
      </ScrollView>
      {card.checking && <AiThinking steps={THINKING} />}
    </View>
  );
}

function Tag({ text, highlight }: { text: string; highlight?: boolean }) {
  return (
    <View style={[styles.tag, highlight && styles.tagOn]}>
      <Text style={[styles.tagText, highlight && styles.tagTextOn]}>{text}</Text>
    </View>
  );
}

function Macro({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.macro}>
      <Text style={styles.macroValue}>{fmt(value)} g</Text>
      <Text style={styles.hint}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tag: { paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: radius.md, backgroundColor: colors.surfaceRaised },
  tagOn: { backgroundColor: ampel.good },
  tagText: { color: colors.text, fontSize: 14, fontWeight: '600' },
  tagTextOn: { color: colors.bg },
  kcal: { color: ampel.good, fontSize: 32, fontWeight: '700' },
  macros: { flexDirection: 'row', gap: spacing.xl },
  macro: { gap: 2 },
  macroValue: { color: colors.text, fontSize: 18, fontWeight: '600' },
  hint: { color: colors.textMuted, fontSize: 13, lineHeight: 18 },
  text: { color: colors.text, fontSize: 15, lineHeight: 22 },
  error: { color: colors.danger, fontSize: 13 },
  check: { gap: 4, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surfaceRaised },
  checkTitle: { color: colors.text, fontSize: 14, fontWeight: '600' },
  ingredient: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 52 },
  box: {
    width: 26, height: 26, borderRadius: 7, borderWidth: 2, borderColor: colors.border,
    alignItems: 'center', justifyContent: 'center',
  },
  boxOn: { backgroundColor: ampel.good, borderColor: ampel.good },
  tick: { color: colors.bg, fontSize: 16, fontWeight: '800' },
  ingredientName: { flex: 1, color: colors.text, fontSize: 16 },
  amount: { color: colors.text, fontSize: 16, fontWeight: '600' },
  done: { color: colors.textMuted, textDecorationLine: 'line-through' },
  row: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
  step: { flexDirection: 'row', gap: spacing.md },
  stepNumber: { color: colors.accent, fontSize: 16, fontWeight: '700', width: 18 },
  stepText: { flex: 1, color: colors.text, fontSize: 15, lineHeight: 22 },
});
