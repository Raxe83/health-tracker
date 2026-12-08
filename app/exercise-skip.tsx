import { Stack, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card, SectionTitle } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { KeyboardForm } from '@/components/ui/KeyboardForm';
import { NumberField } from '@/components/ui/NumberField';
import { colors, spacing } from '@/constants/theme';
import { SKIP_REASONS } from '@/features/workout/exerciseActions';
import { useSkipForm } from '@/features/workout/hooks/useSkipForm';

export default function ExerciseSkipScreen() {
  const { sessionId, itemOrder, name } = useLocalSearchParams<{ sessionId: string; itemOrder: string; name?: string }>();
  const form = useSkipForm(Number(sessionId), Number(itemOrder));

  return (
    <KeyboardForm footer={<Button label="Übung überspringen" onPress={form.save} />}>
      <Stack.Screen options={{ title: 'Übung überspringen' }} />
      <Card>
        <SectionTitle>{name ?? 'Übung'}</SectionTitle>
        <Text style={styles.text}>Warum überspringst du diese Übung?</Text>
        <View style={styles.chips}>
          {SKIP_REASONS.map((reason) => (
            <Chip key={reason} label={reason} onPress={() => form.setReason(reason)} selected={form.reason === reason} />
          ))}
        </View>
      </Card>

      {form.isPain && (
        <Card>
          <NumberField key={form.threshold} label="Schmerzstärke" max={10} min={1} onChange={form.setPain} value={form.pain} />
          <Text style={styles.hint}>
            Der Schmerz wird beim Abschluss automatisch im Tab Symptome vermerkt. Bei anhaltendem Schmerz Physio oder Arzt fragen.
          </Text>
        </Card>
      )}

      <Text style={styles.hint}>
        Die Übung bleibt in der Einheit sichtbar und wird in der Auswertung als übersprungen vermerkt. Du kannst es rückgängig machen.
      </Text>
    </KeyboardForm>
  );
}

const styles = StyleSheet.create({
  text: { color: colors.text, fontSize: 15 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  hint: { color: colors.textMuted, fontSize: 13, lineHeight: 18 },
});
