import { useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated';

import { Button } from '@/components/ui/Button';
import { Card, SectionTitle } from '@/components/ui/Card';
import { FormInput } from '@/components/ui/FormInput';
import { KeyboardForm } from '@/components/ui/KeyboardForm';
import { NumberField } from '@/components/ui/NumberField';
import { ampel, colors, radius, spacing } from '@/constants/theme';
import { AiThinking } from '@/features/ai/AiThinking';
import { MealPicker } from '@/features/nutrition/components/MealPicker';
import { parseNumber } from '@/features/nutrition/format';
import { useMealPhoto, type ReviewItem } from '@/features/nutrition/hooks/useMealPhoto';
import { useLeaveModal } from '@/hooks/useLeaveModal';

const THINKING = ['Sehe mir dein Foto an', 'Erkenne die Zutaten', 'Schätze die Mengen', 'Berechne die Nährwerte', 'Gleiche mit deinen gespeicherten Werten ab'];

/** Ergebnis-Blöcke gleiten nacheinander ein, wie beim Vorschlag des Trainingsplans. */
const enter = (index: number) => FadeInDown.delay(index * 120).duration(350);

type Per100Key = 'kcal' | 'protein' | 'carbs' | 'fat';
const PER100: { key: Per100Key; label: string }[] = [
  { key: 'kcal', label: 'kcal' },
  { key: 'protein', label: 'Protein' },
  { key: 'carbs', label: 'KH' },
  { key: 'fat', label: 'Fett' },
];

export default function MealPhotoScreen() {
  const leave = useLeaveModal();
  const { meal, day } = useLocalSearchParams<{ meal?: string; day?: string }>();
  const photo = useMealPhoto(meal, day);

  if (photo.phase === 'analyzing') {
    return (
      <View style={styles.screen}>
        <AiThinking steps={THINKING} />
      </View>
    );
  }

  if (photo.phase === 'saving') {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.accent} size="large" />
        <Text style={styles.text}>Speichere ...</Text>
      </View>
    );
  }

  if (photo.phase === 'review') {
    return (
      <KeyboardForm
        footer={
          <Button
            disabled={!photo.canSave}
            label={photo.meal ? 'Mahlzeit speichern' : 'Nur Lebensmittel speichern'}
            onPress={photo.save}
          />
        }>
        <Animated.View entering={enter(0)} style={styles.block}>
          {photo.imageUri && <Image source={{ uri: photo.imageUri }} style={styles.image} />}
          <Text style={styles.hint}>
            Das ist eine Schätzung der AI. Prüfe Namen, Mengen und Nährwerte. Korrekturen werden gespeichert und beim nächsten Mal vorgeschlagen.
          </Text>
        </Animated.View>
        {photo.items.map((item, index) => (
          <Animated.View entering={enter(index + 1)} exiting={FadeOut.duration(200)} key={item.key} layout={LinearTransition}>
            <ItemCard item={item} onChange={(patch) => photo.updateItem(item.key, patch)} onRemove={() => photo.removeItem(item.key)} />
          </Animated.View>
        ))}
        <Animated.View entering={enter(photo.items.length + 1)} layout={LinearTransition} style={styles.block}>
          <Card>
            <SectionTitle>Gesamt</SectionTitle>
            <Text style={styles.kcal}>{photo.total.kcal} kcal</Text>
            <Text style={styles.text}>
              Protein {photo.total.protein} g · KH {photo.total.carbs} g · Fett {photo.total.fat} g
            </Text>
          </Card>
          <MealPicker onChange={photo.setMeal} optional value={photo.meal} />
        </Animated.View>
      </KeyboardForm>
    );
  }

  return (
    <View style={styles.idle}>
      <Card>
        <SectionTitle>Mahlzeit per Foto schätzen</SectionTitle>
        <Text style={styles.hint}>
          Die AI erkennt die Zutaten und schätzt Mengen und Nährwerte. Du prüfst und korrigierst das Ergebnis, bevor etwas gespeichert wird.
        </Text>
        {!photo.hasKey && <Text style={styles.warn}>Dafür brauchst du einen eigenen Gemini API-Key.</Text>}
        {photo.error && <Text style={styles.error}>{photo.error}</Text>}
      </Card>
      {photo.hasKey ? (
        <>
          <Button label="Foto aufnehmen" onPress={() => photo.pick('camera')} />
          <Button label="Aus Galerie wählen" onPress={() => photo.pick('library')} variant="secondary" />
        </>
      ) : (
        <Button label="API-Key eintragen" onPress={() => leave('/settings')} />
      )}
    </View>
  );
}

function ItemCard({ item, onChange, onRemove }: { item: ReviewItem; onChange: (patch: Partial<ReviewItem>) => void; onRemove: () => void }) {
  return (
    <Card>
      <FormInput onChangeText={(name) => onChange({ name })} value={item.name} />
      {item.remembered && <Text style={styles.remembered}>Gespeicherte Werte aus deiner Datenbank</Text>}
      <NumberField decimal label="Menge" min={1} onChange={(grams) => onChange({ grams: grams ?? 0 })} step={10} unit="g" value={item.grams} />
      <Text style={styles.label}>Nährwerte pro 100 g</Text>
      <View style={styles.row}>
        {PER100.map((f) => (
          <View key={f.key} style={styles.flex}>
            <Text style={styles.small}>{f.label}</Text>
            <FormInput
              defaultValue={String(item[f.key])}
              keyboardType="decimal-pad"
              onChangeText={(text) => onChange({ [f.key]: parseNumber(text) ?? 0 })}
              style={styles.numInput}
            />
          </View>
        ))}
      </View>
      <Button label="Entfernen" onPress={onRemove} variant="danger" />
    </Card>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  block: { gap: spacing.lg },
  center: { flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', gap: spacing.lg },
  idle: { flex: 1, backgroundColor: colors.bg, padding: spacing.lg, gap: spacing.md },
  image: { width: '100%', height: 180, borderRadius: radius.md },
  text: { color: colors.text, fontSize: 15 },
  hint: { color: colors.textMuted, fontSize: 13, lineHeight: 18 },
  warn: { color: ampel.same, fontSize: 14 },
  error: { color: colors.danger, fontSize: 14 },
  remembered: { color: ampel.good, fontSize: 12 },
  kcal: { color: ampel.good, fontSize: 32, fontWeight: '700' },
  label: { color: colors.textMuted, fontSize: 13 },
  row: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1, gap: spacing.xs },
  small: { color: colors.textMuted, fontSize: 12 },
  numInput: { minHeight: 44, paddingHorizontal: spacing.sm, textAlign: 'center' },
});
