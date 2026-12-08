import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card, SectionTitle } from '@/components/ui/Card';
import { KeyboardForm } from '@/components/ui/KeyboardForm';
import { NumberField } from '@/components/ui/NumberField';
import { ampel, colors, spacing } from '@/constants/theme';
import { MealPicker } from '@/features/nutrition/components/MealPicker';
import { PortionCard } from '@/features/nutrition/components/PortionCard';
import { useMealForm } from '@/features/nutrition/hooks/useMealForm';

type Params = { foodId?: string; entryId?: string; meal?: string; day?: string };

export default function MealAddScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<Params>();
  const form = useMealForm({
    foodId: params.foodId ? Number(params.foodId) : undefined,
    entryId: params.entryId ? Number(params.entryId) : undefined,
    meal: params.meal,
    day: params.day,
  });
  const [picked, setPicked] = useState(0);

  if (!form.ready) return null;

  const name = form.entry?.foodName ?? form.food?.name ?? 'Lebensmittel';
  const p = form.preview;

  return (
    <KeyboardForm
      footer={
        <Button
          disabled={!form.canSave}
          label={form.entry ? 'Speichern' : form.meal ? 'Hinzufügen' : 'Nur Lebensmittel speichern'}
          onPress={form.save}
        />
      }>
      <Stack.Screen options={{ title: form.entry ? 'Eintrag bearbeiten' : 'Menge erfassen' }} />
      <Card>
        <Text style={styles.name}>{name}</Text>
        {form.food && (
          <Text style={styles.meta}>
            pro 100 g: {Math.round(form.food.kcal)} kcal, {form.food.protein} g Protein, {form.food.carbs} g KH, {form.food.fat} g Fett
          </Text>
        )}
        {/* Das Feld liest seinen Wert nur beim Aufbau, nach einer Portionswahl wird es neu aufgebaut. */}
        <NumberField key={picked} decimal label="Menge" min={1} onChange={form.setGrams} step={10} unit="g" value={form.grams} />
      </Card>

      {form.food && (
        <PortionCard
          food={form.food}
          grams={form.grams}
          onGrams={(grams) => {
            form.setGrams(grams);
            setPicked((n) => n + 1);
          }}
          onSaveServing={async (grams, label) => {
            await form.saveServing(grams, label);
            setPicked((n) => n + 1);
          }}
        />
      )}

      {p && (
        <Card>
          <SectionTitle>Das ergibt</SectionTitle>
          <Text style={styles.kcal}>{p.kcal} kcal</Text>
          <View style={styles.macros}>
            <Text style={styles.macro}>Protein {p.protein} g</Text>
            <Text style={styles.macro}>KH {p.carbs} g</Text>
            <Text style={styles.macro}>Fett {p.fat} g</Text>
          </View>
        </Card>
      )}

      {/* Bestehende Einträge behalten ihre Mahlzeit, dafür gibt es "Eintrag löschen". */}
      <MealPicker onChange={form.setMeal} optional={!form.entry} value={form.meal} />

      {form.food?.recipeId ? (
        <Button
          label="Rezeptkarte öffnen"
          onPress={() => router.push({ pathname: '/recipe', params: { id: String(form.food?.recipeId) } })}
          variant="secondary"
        />
      ) : null}
      {form.food && (
        <Button
          label={form.food.recipeId ? 'Gericht bearbeiten' : 'Lebensmittel bearbeiten'}
          onPress={() =>
            form.food?.recipeId
              ? router.push({ pathname: '/recipe-form', params: { id: String(form.food?.recipeId) } })
              : router.push({ pathname: '/food-form', params: { id: String(form.food?.id) } })
          }
          variant="secondary"
        />
      )}
      {form.entry && <Button label="Eintrag löschen" onPress={form.remove} variant="danger" />}
    </KeyboardForm>
  );
}

const styles = StyleSheet.create({
  name: { color: colors.text, fontSize: 20, fontWeight: '600' },
  meta: { color: colors.textMuted, fontSize: 13, lineHeight: 18 },
  kcal: { color: ampel.good, fontSize: 32, fontWeight: '700' },
  macros: { flexDirection: 'row', gap: spacing.lg },
  macro: { color: colors.text, fontSize: 15 },
});
