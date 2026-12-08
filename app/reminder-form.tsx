import { Stack, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card, SectionTitle } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { FormInput } from '@/components/ui/FormInput';
import { KeyboardForm } from '@/components/ui/KeyboardForm';
import { NumberField } from '@/components/ui/NumberField';
import { colors, spacing } from '@/constants/theme';
import { inDays, useReminderForm } from '@/features/reminders/useReminderForm';

const WEEKDAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const STARTS = ['Heute', 'Morgen', 'Übermorgen'];
const dateLabel = (day: string) => `${day.slice(8, 10)}.${day.slice(5, 7)}.${day.slice(0, 4)}`;

export default function ReminderFormScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const form = useReminderForm(params.id ? Number(params.id) : undefined);
  // Die Zahlenfelder übernehmen ihren Startwert nur beim Mounten, daher erst nach dem Laden rendern.
  if (!form.ready) return null;

  return (
    <KeyboardForm footer={<Button disabled={!form.canSave} label="Speichern" onPress={form.save} />}>
      <Stack.Screen options={{ title: form.isEdit ? 'Erinnerung bearbeiten' : 'Neue Erinnerung' }} />
      <Card>
        <SectionTitle>Woran erinnern?</SectionTitle>
        <FormInput autoFocus={!form.isEdit} onChangeText={form.setTitle} placeholder="z. B. Kreatin nehmen" value={form.title} />
        <FormInput onChangeText={form.setNote} placeholder="Hinweis (optional), z. B. 5 g mit Wasser" value={form.note} />
      </Card>
      <Card>
        <SectionTitle>Uhrzeit</SectionTitle>
        <NumberField label="Stunde" max={23} min={0} onChange={form.setHour} unit="Uhr" value={form.hour} />
        <NumberField label="Minute" max={59} min={0} onChange={form.setMinute} step={5} unit="Min." value={form.minute} />
      </Card>
      <Card>
        <SectionTitle>Wie oft?</SectionTitle>
        <View style={styles.chips}>
          <Chip label="Täglich" onPress={() => form.setFrequency('daily')} selected={form.frequency === 'daily'} />
          <Chip label="Alle paar Tage" onPress={() => form.setFrequency('interval')} selected={form.frequency === 'interval'} />
          <Chip label="Wochentage" onPress={() => form.setFrequency('weekdays')} selected={form.frequency === 'weekdays'} />
        </View>
        {form.frequency === 'weekdays' && (
          <View style={styles.chips}>
            {WEEKDAYS.map((label, index) => (
              <Chip key={label} label={label} onPress={() => form.toggleWeekday(index)} selected={form.weekdays.includes(index)} />
            ))}
          </View>
        )}
        {form.frequency === 'interval' && (
          <>
            <NumberField label="Abstand" max={365} min={2} onChange={form.setIntervalDays} unit="Tage" value={form.intervalDays} />
            <SectionTitle>Erstes Mal</SectionTitle>
            <View style={styles.chips}>
              {STARTS.map((label, offset) => (
                <Chip key={label} label={label} onPress={() => form.setStartDay(inDays(offset))} selected={form.startDay === inDays(offset)} />
              ))}
            </View>
            <Text style={styles.hint}>Gezählt wird ab dem {dateLabel(form.startDay)}.</Text>
          </>
        )}
      </Card>
      {form.isEdit && (
        <Card>
          <Chip label={form.isActive ? 'Aktiv' : 'Pausiert'} onPress={() => form.setActive(!form.isActive)} selected={form.isActive} />
          <Button label="Erinnerung löschen" onPress={form.remove} variant="danger" />
        </Card>
      )}
    </KeyboardForm>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  hint: { color: colors.textMuted, fontSize: 13 },
});
