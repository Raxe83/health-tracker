import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card, SectionTitle } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { FormInput } from '@/components/ui/FormInput';
import { KeyboardForm } from '@/components/ui/KeyboardForm';
import { colors, spacing } from '@/constants/theme';
import { usePainThreshold } from '@/features/settings/usePainThreshold';
import { EvaluationCard } from '@/features/workout/components/EvaluationCard';
import { TrainedMusclesCard } from '@/features/workout/components/TrainedMusclesCard';
import { evaluateExercise, groupSets } from '@/features/workout/evaluate';
import { durationMinutes } from '@/features/workout/format';
import { useWorkout } from '@/features/workout/hooks/useWorkout';
import { useSaveAsPlan } from '@/features/workout/hooks/useSaveAsPlan';
import { useWorkoutFinish } from '@/features/workout/hooks/useWorkoutFinish';
import { useLeaveModal } from '@/hooks/useLeaveModal';

const FEELINGS = ['Schlecht', 'Mäßig', 'Okay', 'Gut', 'Super'];

export default function WorkoutFinishScreen() {
  const leave = useLeaveModal();
  const { id } = useLocalSearchParams<{ id: string }>();
  const workout = useWorkout(Number(id));
  const painThreshold = usePainThreshold();
  const finish = useWorkoutFinish(workout.detail, workout.reload);
  const savePlan = useSaveAsPlan(workout.detail);

  if (!workout.detail) return null;
  const { session, sets } = workout.detail;
  const isFinished = session.endedAt !== null;
  const feeling = finish.feeling ?? session.feeling;
  const minutes = durationMinutes(session.startedAt, session.endedAt);

  const evaluations = groupSets(sets).map((group) =>
    evaluateExercise(group, workout.previous[group.exerciseId] ?? null, painThreshold),
  );
  const plannedSets = sets.filter((s) => !s.skipped);
  const doneCount = plannedSets.filter((s) => s.done).length;
  const skippedExercises = groupSets(sets).filter((g) => g.sets.every((s) => s.skipped)).length;

  // Ein Klick genügt: speichert das Training und geht direkt zurück zum Training-Tab.
  const footer = isFinished ? (
    <Button label="Fertig" onPress={() => leave('/training')} />
  ) : (
    <Button label="Training abschließen" onPress={() => finish.finish(() => leave('/training'))} />
  );

  return (
    <KeyboardForm footer={footer}>
      <Text style={styles.summary}>
        {session.name}  ·  {doneCount} von {plannedSets.length} Sätzen
        {skippedExercises > 0 ? `  ·  ${skippedExercises} Übung${skippedExercises > 1 ? 'en' : ''} übersprungen` : ''}
        {minutes ? `  ·  ${minutes} min` : ''}
      </Text>

      {finish.loggedType && (
        <Text style={styles.logged}>Schmerz wurde automatisch im Tab Symptome ({finish.loggedType}) gespeichert.</Text>
      )}

      {isFinished && finish.openSets > 0 && (
        <Card>
          <Text style={styles.note}>{finish.openLabel} und fehlen bei Muskeln, Volumen und Bestwerten.</Text>
          <Button label="Als erledigt zählen" onPress={finish.countOpenSets} variant="secondary" />
        </Card>
      )}

      <TrainedMusclesCard groups={groupSets(sets)} />

      {evaluations.map((evaluation) => {
        const { group, suggestion } = evaluation;
        return (
          <EvaluationCard
            key={group.sets[0].itemOrder}
            applied={group.planExerciseId !== null && finish.applied.includes(group.planExerciseId)}
            canApply={group.planExerciseId !== null}
            evaluation={evaluation}
            onApply={() => suggestion && finish.applySuggestion(group, suggestion)}
          />
        );
      })}

      {savePlan.savedPlanId !== null ? (
        <Card>
          <SectionTitle>Als Plan gespeichert</SectionTitle>
          <Text style={styles.note}>Du findest ihn unter Training bei den Trainingsplänen.</Text>
          <Button
            label="Plan öffnen"
            onPress={() => leave({ pathname: '/plan/[id]', params: { id: String(savePlan.savedPlanId) } })}
            variant="secondary"
          />
        </Card>
      ) : (
        session.planId === null &&
        sets.length > 0 && (
          <Card>
            <SectionTitle>Dauerhaft als Plan speichern</SectionTitle>
            <FormInput onChangeText={savePlan.setName} placeholder={savePlan.placeholder} value={savePlan.name} />
            <Button label="Als Plan speichern" onPress={savePlan.save} variant="secondary" />
          </Card>
        )
      )}

      <Card>
        <SectionTitle>Wie fühlte sich das Training an?</SectionTitle>
        <View style={styles.chips}>
          {FEELINGS.map((label, index) => (
            <Chip
              key={label}
              label={label}
              selected={feeling === index + 1}
              onPress={() => !isFinished && finish.setFeeling(index + 1)}
            />
          ))}
        </View>
        {isFinished ? (
          session.note ? <Text style={styles.note}>{session.note}</Text> : null
        ) : (
          <FormInput multiline onChangeText={finish.setNote} placeholder="Notiz, z. B. Knie, Energie, Schlaf" value={finish.note} />
        )}
      </Card>
    </KeyboardForm>
  );
}

const styles = StyleSheet.create({
  summary: { color: colors.textMuted, fontSize: 14 },
  logged: { color: colors.accent, fontSize: 14, lineHeight: 20 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  note: { color: colors.text, fontSize: 15, lineHeight: 22 },
});
