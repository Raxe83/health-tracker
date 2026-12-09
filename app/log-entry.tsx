import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card, SectionTitle } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { FormInput } from '@/components/ui/FormInput';
import { KeyboardForm } from '@/components/ui/KeyboardForm';
import { colors, spacing } from '@/constants/theme';
import { SIDE_OPTIONS, TRIGGERS } from '@/features/symptoms/constants';
import { KneeDetailsForm } from '@/features/symptoms/components/KneeDetailsForm';
import { SeverityPicker } from '@/features/symptoms/components/SeverityPicker';
import { useLogForm } from '@/features/symptoms/hooks/useLogForm';
import { dialog } from '@/features/feedback/feedback';

export default function LogEntryScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string; typeId?: string }>();
  const form = useLogForm({
    id: params.id ? Number(params.id) : undefined,
    initialTypeId: params.typeId ? Number(params.typeId) : undefined,
  });

  const confirmDelete = () =>
    dialog('Eintrag löschen?', 'Das kann nicht rückgängig gemacht werden.', [
      { text: 'Abbrechen', style: 'cancel' },
      { text: 'Löschen', style: 'destructive', onPress: form.remove },
    ]);

  const footer = <Button label="Speichern" onPress={form.save} disabled={form.typeId === null} />;

  return (
    <KeyboardForm footer={footer}>
      <Stack.Screen options={{ title: form.isEdit ? 'Eintrag bearbeiten' : 'Neuer Eintrag' }} />

      <View style={styles.chips}>
        {form.types.map((type) => (
          <Chip
            key={type.id}
            label={type.name}
            selected={type.id === form.typeId}
            onPress={() => form.setTypeId(type.id)}
          />
        ))}
        <Chip label="+ Neues Symptom" selected={false} onPress={() => router.push('/symptom-type')} />
      </View>

      {form.types.length === 0 && (
        <Text style={styles.hint}>Lege zuerst ein Symptom an, z. B. Knie oder Kopfschmerz.</Text>
      )}

      <Card>
        <SectionTitle>Stärke</SectionTitle>
        <SeverityPicker value={form.severity} onChange={form.setSeverity} />
      </Card>

      <Card>
        <SectionTitle>Seite</SectionTitle>
        <View style={styles.chips}>
          {SIDE_OPTIONS.map(({ value, label }) => (
            <Chip
              key={value}
              label={label}
              selected={form.side === value}
              onPress={() => form.setSide(form.side === value ? null : value)}
            />
          ))}
        </View>
      </Card>

      {form.hasJointDetails && (
        <Card>
          <SectionTitle>Gelenk-Details</SectionTitle>
          <KneeDetailsForm value={form.kneeDetails} onChange={form.setKneeDetails} />
        </Card>
      )}

      <Card>
        <SectionTitle>Trigger und Umstände</SectionTitle>
        <View style={styles.chips}>
          {TRIGGERS.map((name) => (
            <Chip
              key={name}
              label={name}
              selected={form.triggers.includes(name)}
              onPress={() => form.toggleTrigger(name)}
            />
          ))}
        </View>
      </Card>

      <Card>
        <SectionTitle>Medikamente</SectionTitle>
        <FormInput
          onChangeText={form.setMedication}
          placeholder="z. B. Ibuprofen 400 mg"
          value={form.medication}
        />
        <SectionTitle>Notiz</SectionTitle>
        <FormInput
          multiline
          onChangeText={form.setNote}
          placeholder="Was ist aufgefallen?"
          value={form.note}
        />
      </Card>

      {form.isEdit && <Button label="Eintrag löschen" onPress={confirmDelete} variant="danger" />}
      <Text style={styles.hint}>Nur Orientierung, kein Ersatz für Arzt oder Physio.</Text>
    </KeyboardForm>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  hint: { color: colors.textMuted, fontSize: 13, textAlign: 'center' },
});
