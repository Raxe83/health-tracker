import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Text, StyleSheet } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card, CardHeader, SectionTitle } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { FormInput } from '@/components/ui/FormInput';
import { KeyboardForm } from '@/components/ui/KeyboardForm';
import { colors } from '@/constants/theme';
import { usePlanForm } from '@/features/training/hooks/usePlanForm';

export default function PlanFormScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const form = usePlanForm(params.id ? Number(params.id) : undefined);

  return (
    <KeyboardForm footer={<Button label="Speichern" onPress={form.save} disabled={!form.canSave} />}>
      <Stack.Screen options={{ title: form.isEdit ? 'Plan bearbeiten' : 'Training erstellen' }} />
      {!form.isEdit && (
        <>
          <Card hero>
            <CardHeader sub="Ziel, Ort und Zeit angeben, die AI schlägt Übungen und Gewichte vor" title="Mit AI planen" />
            <Button label="AI-Vorschlag erstellen" onPress={() => router.replace('/plan-ai')} />
          </Card>
          <SectionTitle>Oder selbst anlegen</SectionTitle>
        </>
      )}
      <Card>
        <SectionTitle>Name</SectionTitle>
        <FormInput onChangeText={form.setName} placeholder="z. B. Push/Pull/Legs oder Knie-Reha" value={form.name} />
      </Card>
      <Card>
        <SectionTitle>Art</SectionTitle>
        <Chip label="Reha-Plan" selected={form.isRehab} onPress={() => form.setIsRehab(!form.isRehab)} />
        <Text style={styles.hint}>Reha-Pläne werden markiert. Übungen und Belastung mit dem Physio abstimmen.</Text>
      </Card>
      <Card>
        <SectionTitle>Notiz</SectionTitle>
        <FormInput multiline onChangeText={form.setNote} placeholder="Ziel, Hinweise" value={form.note} />
      </Card>
    </KeyboardForm>
  );
}

const styles = StyleSheet.create({
  hint: { color: colors.textMuted, fontSize: 13, lineHeight: 18 },
});
