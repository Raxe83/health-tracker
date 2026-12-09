import { Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Button } from '@/components/ui/Button';
import { Card, SectionTitle } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { ChipRow } from '@/components/ui/ChipRow';
import { FormInput } from '@/components/ui/FormInput';
import { KeyboardForm } from '@/components/ui/KeyboardForm';
import { colors, spacing } from '@/constants/theme';
import { AiThinking } from '@/features/ai/AiThinking';
import { CATEGORIES, CATEGORY_LABELS, MODES, MODE_LABELS } from '@/features/training/constants';
import { BodyMap } from '@/features/training/components/BodyMap';
import { EQUIPMENT, MUSCLES } from '@/features/training/muscles';
import { useExerciseForm } from '@/features/training/hooks/useExerciseForm';
import { dialog } from '@/features/feedback/feedback';

const THINKING = ['Lese deinen Screenshot', 'Erkenne die Übung', 'Ordne die Muskeln zu', 'Schreibe die Ausführungsschritte', 'Übernehme Hinweise und Link'];

/** Nach dem Einlesen gleiten die ausgefüllten Karten nacheinander neu ein, wie beim Trainingsplan. */
const reveal = (generation: number, index: number) =>
  generation > 0 ? FadeInDown.delay(index * 140).duration(350) : undefined;

export default function ExerciseFormScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const form = useExerciseForm(params.id ? Number(params.id) : undefined);

  const confirmArchive = () =>
    dialog('Übung archivieren?', 'Bestehende Pläne behalten die Übung.', [
      { text: 'Abbrechen', style: 'cancel' },
      { text: 'Archivieren', style: 'destructive', onPress: form.archive },
    ]);

  const confirmImport = (run: () => void) => {
    if (!form.name.trim() && form.steps.length === 0) {
      run();
      return;
    }
    dialog('Angaben ersetzen?', 'Name, Muskeln, Schritte und Einstellungen werden durch das Eingelesene ersetzt.', [
      { text: 'Abbrechen', style: 'cancel' },
      { text: 'Ersetzen', style: 'destructive', onPress: run },
    ]);
  };
  const confirmPhoto = (source: 'camera' | 'library') => confirmImport(() => form.importFromPhoto(source));

  return (
    <KeyboardForm
      footer={<Button label="Speichern" onPress={form.save} disabled={!form.canSave} />}
      overlay={form.aiBusy && <AiThinking steps={THINKING} />}>
      <Stack.Screen options={{ title: form.isEdit ? 'Übung bearbeiten' : 'Neue Übung' }} />
      <Card>
        <SectionTitle>Aus Screenshot einlesen</SectionTitle>
        <Text style={styles.hint}>
          Mach einen Screenshot der Beschreibung, z. B. von Instagram, und wähle ihn aus. Die AI füllt Name, Muskeln, Schritte und Hinweise aus. Dabei gehen nur die Bilder an Google (Gemini).
        </Text>
        <View style={styles.photoRow}>
          <View style={styles.photoBtn}>
            <Button disabled={form.aiBusy} label="Aus Galerie" onPress={() => confirmPhoto('library')} />
          </View>
          <View style={styles.photoBtn}>
            <Button disabled={form.aiBusy} label="Foto machen" onPress={() => confirmPhoto('camera')} variant="secondary" />
          </View>
        </View>
        {form.aiError && <Text style={styles.error}>{form.aiError}</Text>}
      </Card>
      <Card>
        <SectionTitle>Name</SectionTitle>
        <FormInput autoFocus={!form.isEdit} onChangeText={form.setName} placeholder="z. B. Goblet Squat" value={form.name} />
      </Card>
      <Animated.View entering={reveal(form.generation, 0)} key={`kind-${form.generation}`}>
        <Card>
          <SectionTitle>Kategorie</SectionTitle>
          <ChipRow>
            {CATEGORIES.map((c) => (
              <Chip key={c} label={CATEGORY_LABELS[c]} selected={form.category === c} onPress={() => form.setCategory(c)} />
            ))}
          </ChipRow>
          <SectionTitle>Equipment</SectionTitle>
          <ChipRow scroll>
            {EQUIPMENT.map((e) => (
              <Chip key={e} label={e} selected={form.equipment === e} onPress={() => form.setEquipment(e)} />
            ))}
          </ChipRow>
          <SectionTitle>Erfassung</SectionTitle>
          <ChipRow>
            {MODES.map((m) => (
              <Chip key={m} label={MODE_LABELS[m]} selected={form.mode === m} onPress={() => form.setMode(m)} />
            ))}
          </ChipRow>
        </Card>
      </Animated.View>
      <Animated.View entering={reveal(form.generation, 1)} key={`muscles-${form.generation}`}>
        <Card>
          <SectionTitle>Hauptmuskeln</SectionTitle>
          <View style={styles.map}>
            <BodyMap height={150} primary={form.primary} secondary={form.secondary} />
          </View>
          <ChipRow>
            {MUSCLES.map((m) => (
              <Chip key={m.key} label={m.label} selected={form.primary.includes(m.key)} onPress={() => form.togglePrimary(m.key)} />
            ))}
          </ChipRow>
          <SectionTitle>Hilfsmuskeln</SectionTitle>
          <ChipRow>
            {MUSCLES.map((m) => (
              <Chip key={m.key} label={m.label} selected={form.secondary.includes(m.key)} onPress={() => form.toggleSecondary(m.key)} />
            ))}
          </ChipRow>
        </Card>
      </Animated.View>
      <Animated.View entering={reveal(form.generation, 2)} key={`steps-${form.generation}`}>
        <Card>
          <SectionTitle>Ausführung</SectionTitle>
          {form.steps.map((step, index) => (
            <View key={index} style={styles.step}>
              <Text style={styles.stepNumber}>{index + 1}</Text>
              <FormInput multiline onChangeText={(t) => form.setStep(index, t)} placeholder="Was passiert in diesem Schritt?" style={styles.stepInput} value={step} />
              <Pressable accessibilityLabel={`Schritt ${index + 1} entfernen`} onPress={() => form.removeStep(index)} style={styles.remove}>
                <Text style={styles.removeText}>Weg</Text>
              </Pressable>
            </View>
          ))}
          <Button label="Schritt hinzufügen" onPress={form.addStep} variant="secondary" />
        </Card>
      </Animated.View>
      <Animated.View entering={reveal(form.generation, 3)} key={`extra-${form.generation}`} style={styles.group}>
        <Card>
          <SectionTitle>Link zum Video</SectionTitle>
          <FormInput autoCapitalize="none" autoCorrect={false} keyboardType="url" onChangeText={form.setLink} placeholder="Instagram- oder YouTube-Link (optional)" value={form.link} />
          {form.linkInvalid && <Text style={styles.error}>Das sieht nicht nach einer Webadresse aus.</Text>}
        </Card>
        <Card>
          <SectionTitle>Notiz</SectionTitle>
          <FormInput multiline onChangeText={form.setNote} placeholder="Ausführung, Hinweise" value={form.note} />
        </Card>
      </Animated.View>
      {form.isEdit && <Button label="Übung archivieren" onPress={confirmArchive} variant="danger" />}
    </KeyboardForm>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  map: { alignItems: 'center' },
  group: { gap: spacing.lg },
  hint: { color: colors.textMuted, fontSize: 13, lineHeight: 18 },
  error: { color: colors.danger, fontSize: 13 },
  photoRow: { flexDirection: 'row', gap: spacing.sm },
  photoBtn: { flex: 1 },
  step: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  stepNumber: { color: colors.accent, fontSize: 16, fontWeight: '700', width: 18, paddingTop: 12 },
  stepInput: { flex: 1, minHeight: 48 },
  remove: { minHeight: 44, justifyContent: 'center' },
  removeText: { color: colors.danger, fontSize: 14 },
});
