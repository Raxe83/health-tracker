import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { KeyboardForm } from '@/components/ui/KeyboardForm';
import { colors, spacing, typography } from '@/constants/theme';
import { PlannedDays } from '@/features/schedule/components/PlannedDays';
import { useWeek } from '@/features/schedule/useWeek';
import { BodyMap } from '@/features/training/components/BodyMap';
import { PlanDayCard } from '@/features/training/components/PlanDayCard';
import { usePlanDetail } from '@/features/training/hooks/usePlanDetail';
import { usePlanTree } from '@/features/training/hooks/useTraining';
import { muscleBreakdown } from '@/features/training/muscleBreakdown';
import { estimateDaySeconds, formatMinutes } from '@/features/training/planEstimate';
import {
  addDay,
  archivePlan,
  deleteDay,
  duplicatePlan,
  moveItem,
  renameDay,
} from '@/features/training/planRepository';
import { useStartPlanDay } from '@/features/workout/hooks/useStartPlanDay';
import { relativeDay } from '@/utils/date';
import { dialog, toast } from '@/features/feedback/feedback';

export default function PlanDetailScreen() {
  const router = useRouter();
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id: string }>();
  const planId = Number(id);
  const { tree, reload } = usePlanTree(planId);
  const extras = usePlanDetail(planId);
  const startDay = useStartPlanDay();
  const { schedule } = useWeek();
  const [noteOpen, setNoteOpen] = useState(false);

  if (!tree) return null;

  const confirmDeleteDay = (dayId: number) =>
    dialog('Tag löschen?', 'Alle Übungen dieses Tages werden aus dem Plan entfernt.', [
      { text: 'Abbrechen', style: 'cancel' },
      {
        text: 'Löschen',
        style: 'destructive',
        onPress: async () => {
          await deleteDay(db, dayId);
          toast.deleted('Trainingstag gelöscht');
          reload();
        },
      },
    ]);

  const confirmArchive = () =>
    dialog('Plan archivieren?', 'Der Plan verschwindet aus der Liste.', [
      { text: 'Abbrechen', style: 'cancel' },
      {
        text: 'Archivieren',
        style: 'destructive',
        onPress: async () => {
          await archivePlan(db, planId);
          toast.deleted('Plan archiviert');
          router.back();
        },
      },
    ]);

  const duplicate = async () => {
    const newId = await duplicatePlan(db, planId);
    if (newId) router.replace({ pathname: '/plan/[id]', params: { id: String(newId) } });
  };

  const footer = (
    <Button
      label="Tag hinzufügen"
      onPress={async () => {
        await addDay(db, planId);
        reload();
      }}
    />
  );

  const totalExercises = tree.days.reduce((sum, d) => sum + d.items.length, 0);
  const perWeekSeconds = tree.days.reduce((sum, d) => sum + estimateDaySeconds(d.items), 0);

  // Wochentage, an denen ein bestimmter Plan-Tag eingeplant ist.
  const weekdaysOf = (dayId: number) => schedule.filter((s) => s.dayId === dayId).map((s) => s.weekday);
  const planWeekdays = tree.days.flatMap((d) => weekdaysOf(d.id)).sort((a, b) => a - b);

  const muscles = muscleBreakdown(tree.days.flatMap((d) => d.items), extras.exerciseMap);
  const openMuscles = (dayId?: number) =>
    router.push({ pathname: '/plan-muscles', params: { id: String(planId), ...(dayId && { dayId: String(dayId) }) } });

  return (
    <KeyboardForm footer={footer}>
      <Stack.Screen options={{ title: tree.plan.name }} />

      <Card hero dense>
        <View style={styles.overview}>
          {totalExercises > 0 && (
            <Pressable accessibilityLabel="Übungen nach Muskeln ansehen" accessibilityRole="button" onPress={() => openMuscles()}>
              <BodyMap
                height={130}
                primary={muscles.primary.map((m) => m.muscle)}
                secondary={muscles.secondary.map((m) => m.muscle)}
              />
            </Pressable>
          )}
          <View style={styles.facts}>
            <Text style={styles.headline}>
              {tree.days.length} {tree.days.length === 1 ? 'Tag' : 'Tage'} · {totalExercises} {totalExercises === 1 ? 'Übung' : 'Übungen'}
            </Text>
            <Text style={styles.fact}>{formatMinutes(perWeekSeconds)} pro Woche</Text>
            <Text style={styles.fact}>Zuletzt trainiert: {relativeDay(extras.lastSession)}</Text>
            {tree.plan.isRehab && <Text style={styles.rehab}>Reha: Belastung mit dem Physio abstimmen.</Text>}
          </View>
        </View>
        <PlannedDays onPress={() => router.push('/week-plan')} weekdays={planWeekdays} />
        {tree.plan.note ? (
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: noteOpen }} onPress={() => setNoteOpen(!noteOpen)}>
            <Text numberOfLines={noteOpen ? undefined : 2} style={styles.note}>{tree.plan.note}</Text>
          </Pressable>
        ) : null}
      </Card>

      {tree.days.map((day) => (
        <PlanDayCard
          key={day.id}
          day={day}
          extras={extras}
          weekdays={weekdaysOf(day.id)}
          onShowMuscles={() => openMuscles(day.id)}
          onAddExercise={() => router.push({ pathname: '/exercise-picker', params: { dayId: String(day.id) } })}
          onDelete={() => confirmDeleteDay(day.id)}
          onStart={() => startDay(day.id)}
          onEditItem={(itemId) => router.push({ pathname: '/plan-item', params: { id: String(itemId) } })}
          onMoveItem={async (itemId, direction) => {
            await moveItem(db, itemId, direction);
            reload();
          }}
          onRename={async (name) => {
            await renameDay(db, day.id, name);
            reload();
          }}
        />
      ))}

      <Card>
        <CardHeader title="Plan verwalten" />
        <Button
          icon="✎"
          label="Plan bearbeiten"
          onPress={() => router.push({ pathname: '/plan-form', params: { id: String(planId) } })}
          variant="secondary"
        />
        <Button icon="⎘" label="Plan duplizieren" onPress={duplicate} variant="secondary" />
        <Button label="Plan archivieren" onPress={confirmArchive} variant="danger" />
      </Card>
    </KeyboardForm>
  );
}

const styles = StyleSheet.create({
  overview: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  facts: { flex: 1, gap: 2 },
  headline: { ...typography.bodyStrong, color: colors.text },
  fact: { ...typography.caption, color: colors.textMuted },
  rehab: { ...typography.caption, color: colors.accent },
  note: { ...typography.caption, color: colors.textMuted },
});
