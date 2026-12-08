import { Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card, SectionTitle } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { KeyboardForm } from '@/components/ui/KeyboardForm';
import { NumberField } from '@/components/ui/NumberField';
import { colors, spacing } from '@/constants/theme';
import { BODY_KINDS } from '@/features/stats/constants';
import { useBodyEntry } from '@/features/stats/hooks/useBodyEntry';
import { shortDate } from '@/features/stats/hooks/useStats';
import type { BodyKind } from '@/features/stats/types';

const RECENT = 5;

export default function BodyEntryScreen() {
  const { kind: kindParam } = useLocalSearchParams<{ kind?: string }>();
  const initial = BODY_KINDS.find((k) => k.key === kindParam)?.key ?? 'weight';
  const form = useBodyEntry(initial as BodyKind);
  const recent = [...form.entries].reverse().slice(0, RECENT);

  return (
    <KeyboardForm footer={<Button label="Speichern" onPress={form.save} disabled={!form.ready || !form.value} />}>
      <Stack.Screen options={{ title: 'Messung eintragen' }} />
      <Card>
        <SectionTitle>Was?</SectionTitle>
        <View style={styles.chips}>
          {BODY_KINDS.map((k) => (
            <Chip key={k.key} label={k.label} onPress={() => form.setKind(k.key)} selected={form.kind === k.key} />
          ))}
        </View>
      </Card>

      {form.ready && (
        <Card>
          <NumberField
            key={`${form.kind}-${form.version}`}
            decimal
            label={form.config.label}
            min={1}
            onChange={form.setValue}
            step={form.config.step}
            unit={form.config.unit}
            value={form.value}
          />
          <Text style={styles.hint}>Startwert ist deine letzte Messung. Gespeichert wird für heute.</Text>
        </Card>
      )}

      {recent.length > 0 && (
        <Card>
          <SectionTitle>Letzte Messungen</SectionTitle>
          {recent.map((e) => (
            <View key={e.id} style={styles.entry}>
              <Text style={styles.entryText}>
                {shortDate(e.day)}  ·  {e.value} {form.config.unit}
              </Text>
              <Pressable accessibilityLabel="Messung löschen" onPress={() => form.remove(e.id)} style={styles.remove}>
                <Text style={styles.removeText}>Löschen</Text>
              </Pressable>
            </View>
          ))}
        </Card>
      )}
    </KeyboardForm>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  hint: { color: colors.textMuted, fontSize: 13 },
  entry: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 44 },
  entryText: { color: colors.text, fontSize: 15 },
  remove: { minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.sm },
  removeText: { color: colors.danger, fontSize: 14 },
});
