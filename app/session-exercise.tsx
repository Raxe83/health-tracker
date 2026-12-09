import { Stack, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { KeyboardForm } from '@/components/ui/KeyboardForm';
import { NumberField } from '@/components/ui/NumberField';
import { colors } from '@/constants/theme';
import { ICONS } from '@/features/quick-actions/icons';
import { useExerciseImages } from '@/features/training/hooks/useExerciseImages';
import { SortableList, type SortItem } from '@/features/workout/components/SortableList';
import { useSessionExerciseForm } from '@/features/workout/hooks/useSessionExerciseForm';

export default function SessionExerciseScreen() {
  const { sessionId, exerciseId, replaceOrder } = useLocalSearchParams<{
    sessionId: string;
    exerciseId: string;
    replaceOrder?: string;
  }>();
  const isReplace = replaceOrder !== undefined;
  const form = useSessionExerciseForm(Number(sessionId), Number(exerciseId), isReplace ? Number(replaceOrder) : undefined);

  const images = useExerciseImages([...form.existing.map((e) => e.exerciseId), Number(exerciseId)]);

  // Erst rendern, wenn geladen: die Zahlenfelder übernehmen ihren Startwert nur beim Mounten.
  if (!form.exercise) return null;
  const isTime = form.exercise.mode === 'time';

  // Alle Übungen der Einheit, die neue steht an der gewählten Stelle und lässt sich ziehen.
  const items: SortItem[] = form.existing.map((e) => ({
    key: e.key,
    name: e.name,
    image: images[e.exerciseId],
    meta: `${e.sets} Sätze`,
    draggable: false,
  }));
  items.splice(form.position - 1, 0, {
    key: 'new',
    name: form.exercise.name,
    image: images[Number(exerciseId)],
    meta: 'Neu, hier einfügen',
    highlight: true,
  });

  return (
    <KeyboardForm footer={<Button label={isReplace ? 'Übung ersetzen' : 'Zum Training hinzufügen'} onPress={form.save} />}>
      <Stack.Screen options={{ title: form.exercise.name }} />
      <Card>
        <NumberField label="Sätze" min={1} onChange={form.setSets} value={form.sets} />
        <NumberField
          label={isTime ? 'Sekunden' : 'Wiederholungen'}
          min={1}
          onChange={form.setReps}
          step={isTime ? 5 : 1}
          unit={isTime ? 's' : undefined}
          value={form.reps}
        />
        {form.exercise.mode === 'weight_reps' && (
          <NumberField decimal label="Gewicht" onChange={form.setWeight} step={2.5} unit="kg" value={form.weight} />
        )}
        <NumberField label="Pause" onChange={form.setRestSec} step={15} unit="s" value={form.restSec} />
      </Card>
      {!isReplace && form.existing.length > 0 && (
        <Card>
          <CardHeader icon={ICONS.move} sub="Am Griff rechts ziehen" title="Position im Training" />
          <SortableList handleOnly items={items} onMove={(_, to) => form.setPosition(to + 1)} />
        </Card>
      )}
      <Text style={styles.hint}>
        Diese Werte gelten nur für diese Einheit. Im Training kannst du jeden Satz noch anpassen.
      </Text>
    </KeyboardForm>
  );
}

const styles = StyleSheet.create({
  hint: { color: colors.textMuted, fontSize: 13, lineHeight: 18 },
});
