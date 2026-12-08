import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { Button } from '@/components/ui/Button';
import { KeyboardForm } from '@/components/ui/KeyboardForm';
import { colors } from '@/constants/theme';
import { ExerciseList } from '@/features/training/components/ExerciseList';
import { getExercise } from '@/features/training/exerciseRepository';
import { addPlanItem } from '@/features/training/planRepository';
import type { Exercise } from '@/features/training/types';

type Params = { dayId?: string; sessionId?: string; replaceOrder?: string; replaceExerciseId?: string };

export default function ExercisePickerScreen() {
  const router = useRouter();
  const db = useSQLiteContext();
  const { dayId, sessionId, replaceOrder, replaceExerciseId } = useLocalSearchParams<Params>();
  const [replaced, setReplaced] = useState<Exercise | null>(null);

  // Beim Ersetzen die alte Übung laden, damit ähnliche oben stehen.
  useEffect(() => {
    if (!replaceExerciseId) return;
    let active = true;
    getExercise(db, Number(replaceExerciseId)).then((e) => {
      if (active) setReplaced(e);
    });
    return () => {
      active = false;
    };
  }, [db, replaceExerciseId]);

  return (
    <KeyboardForm footer={<Button label="Neue Übung anlegen" onPress={() => router.push('/exercise-form')} variant="secondary" />}>
      {replaced && <Text style={styles.hint}>Ersatz für {replaced.name}. Ähnliche Übungen stehen oben.</Text>}
      <ExerciseList
        similarTo={replaced ?? undefined}
        onSelect={async (exercise) => {
          if (sessionId) {
            // Einmalig für die laufende Einheit: erst Zielwerte festlegen.
            router.replace({
              pathname: '/session-exercise',
              params: { sessionId, exerciseId: String(exercise.id), replaceOrder },
            });
            return;
          }
          await addPlanItem(db, Number(dayId), exercise);
          router.back();
        }}
      />
    </KeyboardForm>
  );
}

const styles = StyleSheet.create({
  hint: { color: colors.textMuted, fontSize: 13 },
});
