import { Stack, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card, SectionTitle } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { FormInput } from '@/components/ui/FormInput';
import { KeyboardForm } from '@/components/ui/KeyboardForm';
import { colors, spacing } from '@/constants/theme';
import { useTypeForm } from '@/features/symptoms/hooks/useTypeForm';
import { dialog } from '@/features/feedback/feedback';

export default function SymptomTypeScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const form = useTypeForm(params.id ? Number(params.id) : undefined);

  const confirmArchive = () =>
    dialog(
      'Symptom archivieren?',
      'Das Symptom verschwindet aus der Auswahl. Bestehende Einträge bleiben erhalten.',
      [
        { text: 'Abbrechen', style: 'cancel' },
        { text: 'Archivieren', style: 'destructive', onPress: form.archive },
      ],
    );

  return (
    <KeyboardForm footer={<Button label="Speichern" onPress={form.save} disabled={!form.canSave} />}>
      <Stack.Screen options={{ title: form.isEdit ? 'Symptom bearbeiten' : 'Neues Symptom' }} />
      <Card>
        <SectionTitle>Name</SectionTitle>
        <FormInput
          autoFocus={!form.isEdit}
          onChangeText={form.setName}
          placeholder="z. B. Knie, Kopfschmerz, Nebenhöhlen"
          value={form.name}
        />
      </Card>
      <Card>
        <SectionTitle>Zusatzfelder</SectionTitle>
        <Chip
          label="Gelenk-Details erfassen"
          selected={form.jointDetails}
          onPress={() => form.setJointDetails(!form.jointDetails)}
        />
        <Text style={styles.hint}>
          Fügt Schwellung, Instabilität, Knacken, Schmerz bei Treppen und Beugung in Grad hinzu.
          Sinnvoll für Knie oder andere Gelenke.
        </Text>
      </Card>
      {form.isEdit && <Button label="Symptom archivieren" onPress={confirmArchive} variant="danger" />}
    </KeyboardForm>
  );
}

const styles = StyleSheet.create({
  hint: { color: colors.textMuted, fontSize: 13, lineHeight: 18, marginTop: spacing.xs },
});
