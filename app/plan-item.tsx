import { Stack, useLocalSearchParams } from 'expo-router';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { KeyboardForm } from '@/components/ui/KeyboardForm';
import { NumberField } from '@/components/ui/NumberField';
import { usePlanItemForm } from '@/features/training/hooks/usePlanItemForm';
import { dialog } from '@/features/feedback/feedback';

export default function PlanItemScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const form = usePlanItemForm(Number(id));

  // Erst rendern, wenn geladen: die Zahlenfelder übernehmen ihren Startwert nur beim Mounten.
  if (!form.item) return null;
  const isTime = form.item.mode === 'time';

  const confirmDelete = () =>
    dialog('Übung aus Plan entfernen?', undefined, [
      { text: 'Abbrechen', style: 'cancel' },
      { text: 'Entfernen', style: 'destructive', onPress: form.remove },
    ]);

  return (
    <KeyboardForm footer={<Button label="Speichern" onPress={form.save} />}>
      <Stack.Screen options={{ title: form.item.exerciseName }} />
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
        {form.item.mode === 'weight_reps' && (
          <NumberField decimal label="Gewicht" onChange={form.setWeight} step={2.5} unit="kg" value={form.weight} />
        )}
        <NumberField label="Pause" onChange={form.setRestSec} step={15} unit="s" value={form.restSec} />
      </Card>
      <Button label="Aus Plan entfernen" onPress={confirmDelete} variant="danger" />
    </KeyboardForm>
  );
}
