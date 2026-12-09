import { Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Button } from '@/components/ui/Button';
import { Card, SectionTitle } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { FormInput } from '@/components/ui/FormInput';
import { KeyboardForm } from '@/components/ui/KeyboardForm';
import { NumberField } from '@/components/ui/NumberField';
import { ampel, colors, spacing } from '@/constants/theme';
import { AiThinking } from '@/features/ai/AiThinking';
import { FoodRow } from '@/features/nutrition/components/FoodRow';
import { useRecipeForm, type RecipeAiJob } from '@/features/nutrition/hooks/useRecipeForm';
import { dialog, toast } from '@/features/feedback/feedback';

const MAX_SUGGESTIONS = 6;

/** Was die AI je nach Hilfe gerade tut. */
const thinkingSteps = (job: RecipeAiJob, name: string): string[] => {
  if (job === 'photo') {
    return ['Lese die Rezeptseite', 'Erkenne Titel und Portionen', 'Übernehme die Zutaten', 'Rechne Mengen in Gramm um', 'Schreibe die Zubereitungsschritte'];
  }
  if (job === 'suggest') {
    return [`Plane ein Rezept für ${name.trim()}`, 'Wähle die Zutaten', 'Schätze die Nährwerte', 'Schreibe die Zubereitungsschritte'];
  }
  return ['Lese deine Zutatenliste', 'Rechne Mengen in Gramm um', 'Schätze die Nährwerte', 'Lege fehlende Lebensmittel an'];
};

/** Nach einem AI-Ergebnis gleiten die betroffenen Karten nacheinander neu ein, wie beim Trainingsplan. */
const reveal = (generation: number, index: number) =>
  generation > 0 ? FadeInDown.delay(index * 140).duration(350) : undefined;

export default function RecipeFormScreen() {
  const params = useLocalSearchParams<{ id?: string; fromMeal?: string; day?: string }>();
  const form = useRecipeForm({
    id: params.id ? Number(params.id) : undefined,
    fromMeal: params.fromMeal,
    day: params.day,
  });

  const confirmArchive = () =>
    dialog('Gericht archivieren?', 'Es verschwindet aus der Suche. Geloggte Mahlzeiten bleiben erhalten.', [
      { text: 'Abbrechen', style: 'cancel' },
      { text: 'Archivieren', style: 'destructive', onPress: async () => { await form.archive(); toast.deleted('Gericht archiviert'); } },
    ]);

  if (!form.ready) return null;

  const { totals } = form;
  const used = new Set(form.items.map((i) => i.food.id));
  const confirmSuggest = () => {
    if (form.items.length === 0 && form.steps.length === 0) {
      form.suggest();
      return;
    }
    dialog('Rezept ersetzen?', 'Zutaten, Schritte und Zeit werden durch den Vorschlag der AI ersetzt.', [
      { text: 'Abbrechen', style: 'cancel' },
      { text: 'Ersetzen', style: 'destructive', onPress: form.suggest },
    ]);
  };
  const confirmPhoto = (source: 'camera' | 'library') => {
    if (form.items.length === 0 && form.steps.length === 0) {
      form.importFromPhoto(source);
      return;
    }
    dialog('Rezept ersetzen?', 'Zutaten, Schritte und Zeit werden durch das eingelesene Rezept ersetzt.', [
      { text: 'Abbrechen', style: 'cancel' },
      { text: 'Ersetzen', style: 'destructive', onPress: () => form.importFromPhoto(source) },
    ]);
  };
  const suggestions = form.foods.filter((f) => !used.has(f.id)).slice(0, MAX_SUGGESTIONS);

  return (
    <KeyboardForm
      footer={<Button label="Gericht speichern" onPress={form.save} disabled={!form.canSave} />}
      overlay={form.aiJob && <AiThinking steps={thinkingSteps(form.aiJob, form.name)} />}>
      <Stack.Screen options={{ title: form.isEdit ? 'Gericht bearbeiten' : 'Neues Gericht' }} />
      <Card>
        <SectionTitle>Name</SectionTitle>
        <FormInput autoFocus={!form.isEdit && form.items.length === 0} onChangeText={form.setName} placeholder="z. B. Chili con Carne" value={form.name} />
        <NumberField label="Portionen" min={1} onChange={form.setServings} unit="Stk." value={form.servings} />
      </Card>

      <Card>
        <SectionTitle>AI-Hilfe</SectionTitle>
        <Text style={styles.hint}>Rezept aus dem Kochbuch einlesen: Foto der Seite machen oder aus der Galerie wählen, bei mehreren Seiten bis zu 4 auf einmal.</Text>
        <View style={styles.photoRow}>
          <View style={styles.photoBtn}>
            <Button disabled={form.aiBusy} label="Foto machen" onPress={() => confirmPhoto('camera')} />
          </View>
          <View style={styles.photoBtn}>
            <Button disabled={form.aiBusy} label="Aus Galerie" onPress={() => confirmPhoto('library')} />
          </View>
        </View>
        <Button
          disabled={form.aiBusy || form.name.trim().length === 0}
          label="Rezept zum Namen vorschlagen"
          onPress={confirmSuggest}
          variant="secondary"
        />
        <FormInput
          multiline
          onChangeText={form.setIngredientText}
          placeholder="Oder Zutaten eintippen: 200 g Nudeln, 1 Zwiebel, 2 EL Öl"
          value={form.ingredientText}
        />
        <Button
          disabled={form.aiBusy || form.ingredientText.trim().length === 0}
          label="Zutaten per AI hinzufügen"
          onPress={form.addIngredientsFromText}
          variant="secondary"
        />
        <Text style={styles.hint}>
          Die AI legt fehlende Lebensmittel mit geschätzten Nährwerten an. Gesendet wird nur dieser Text, bzw. beim Einlesen die gewählten Fotos, an Google (Gemini). Prüfe die Werte.
        </Text>
        {form.aiError && <Text style={styles.error}>{form.aiError}</Text>}
      </Card>

      <Animated.View entering={reveal(form.generation, 0)} key={`items-${form.generation}`}>
        <Card>
          <SectionTitle>Zutaten</SectionTitle>
          {form.items.length === 0 && <Text style={styles.hint}>Noch keine Zutaten. Such unten ein Lebensmittel und tippe darauf.</Text>}
          {form.items.map((item) => (
            <View key={item.food.id} style={styles.item}>
              <View style={styles.itemHead}>
                <Text numberOfLines={1} style={styles.itemName}>{item.food.name}</Text>
                <Pressable accessibilityLabel={`${item.food.name} entfernen`} onPress={() => form.removeItem(item.food.id)} style={styles.remove}>
                  <Text style={styles.removeText}>Entfernen</Text>
                </Pressable>
              </View>
              <NumberField decimal label="Menge" min={1} onChange={(g) => form.setGrams(item.food.id, g)} step={10} unit="g" value={item.grams} />
            </View>
          ))}
        </Card>
      </Animated.View>

      <Animated.View entering={reveal(form.generation, 1)} key={`steps-${form.generation}`}>
        <Card>
          <SectionTitle>Zubereitung</SectionTitle>
          <NumberField label="Dauer gesamt" min={0} onChange={form.setPrepMinutes} step={5} unit="Min." value={form.prepMinutes} />
          {form.steps.map((step, index) => (
            <View key={index} style={styles.step}>
              <Text style={styles.stepNumber}>{index + 1}</Text>
              <FormInput
                multiline
                onChangeText={(t) => form.setStep(index, t)}
                placeholder="Was passiert in diesem Schritt?"
                style={styles.stepInput}
                value={step}
              />
              <Pressable accessibilityLabel={`Schritt ${index + 1} entfernen`} onPress={() => form.removeStep(index)} style={styles.remove}>
                <Text style={styles.removeText}>Weg</Text>
              </Pressable>
            </View>
          ))}
          <Button label="Schritt hinzufügen" onPress={form.addStep} variant="secondary" />
        </Card>
      </Animated.View>

      <Card>
        <SectionTitle>Zutat hinzufügen</SectionTitle>
        <FormInput onChangeText={form.setQuery} placeholder="Lebensmittel suchen" value={form.query} />
        {suggestions.length === 0 && <Text style={styles.hint}>Nichts gefunden. Lege das Lebensmittel zuerst über Ernährung an.</Text>}
        {suggestions.map((food) => (
          <FoodRow key={food.id} food={food} onPress={() => form.addItem(food)} />
        ))}
      </Card>

      <Card>
        <SectionTitle>Gewicht nach dem Kochen</SectionTitle>
        <Chip label="Summe der Zutaten verwenden" onPress={form.toggleCustomTotal} selected={!form.customTotal} />
        {form.customTotal && (
          <NumberField decimal label="Fertiggewicht" min={1} onChange={form.setTotalG} step={50} unit="g" value={form.totalG} />
        )}
        <Text style={styles.hint}>Beim Kochen verdampft Wasser. Wiegst du das fertige Gericht, werden die Werte pro 100 g genauer.</Text>
      </Card>

      {form.items.length > 0 && (
        <Card>
          <SectionTitle>{`Pro Portion (${Math.round(totals.servingG)} g)`}</SectionTitle>
          <Text style={styles.kcal}>{totals.perServing.kcal} kcal</Text>
          <View style={styles.macros}>
            <Text style={styles.macro}>Protein {totals.perServing.protein} g</Text>
            <Text style={styles.macro}>KH {totals.perServing.carbs} g</Text>
            <Text style={styles.macro}>Fett {totals.perServing.fat} g</Text>
          </View>
          <Text style={styles.hint}>Pro 100 g: {totals.per100.kcal} kcal, {totals.per100.protein} g Protein</Text>
        </Card>
      )}

      {form.isEdit && <Button label="Gericht archivieren" onPress={confirmArchive} variant="danger" />}
    </KeyboardForm>
  );
}

const styles = StyleSheet.create({
  error: { color: colors.danger, fontSize: 13 },
  photoRow: { flexDirection: 'row', gap: spacing.sm },
  photoBtn: { flex: 1 },
  step: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  stepNumber: { color: colors.accent, fontSize: 16, fontWeight: '700', width: 18, paddingTop: 12 },
  stepInput: { flex: 1, minHeight: 48 },
  hint: { color: colors.textMuted, fontSize: 13, lineHeight: 18 },
  item: { gap: spacing.sm, paddingBottom: spacing.sm },
  itemHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  itemName: { color: colors.text, fontSize: 16, fontWeight: '600', flex: 1 },
  remove: { minHeight: 40, justifyContent: 'center' },
  removeText: { color: colors.danger, fontSize: 14 },
  kcal: { color: ampel.good, fontSize: 32, fontWeight: '700' },
  macros: { flexDirection: 'row', gap: spacing.lg },
  macro: { color: colors.text, fontSize: 15 },
});
