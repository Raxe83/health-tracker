import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card, SectionTitle } from '@/components/ui/Card';
import { MacroRing } from '@/features/nutrition/components/MacroRing';
import { MusclesCard, WeekProgressCard } from '@/features/progress/components/ProgressSection';
import { useProgress } from '@/features/progress/useProgress';
import { todaysPlanDay } from '@/features/schedule/logic';
import { useWeek } from '@/features/schedule/useWeek';
import { useStartPlanDay } from '@/features/workout/hooks/useStartPlanDay';
import { StatTile } from './StatTile';
import type { DashboardData } from './useDashboard';

const RING_SIZE = 136;

/** Kennzahlen des Tages: Ernährung, Trainingswoche mit Start-Button, belastete Muskeln, Gewicht. */
export function TodayDashboard({ data }: { data: DashboardData }) {
  const router = useRouter();
  const { eaten, goal, weight, active } = data;
  const progress = useProgress();
  const week = useWeek();
  const startDay = useStartPlanDay();
  const todayPlan = todaysPlanDay(week.week);

  return (
    <>
      <Card>
        <SectionTitle>Ernährung heute</SectionTitle>
        <Pressable onPress={() => router.push('/nutrition')} style={styles.rings}>
          <MacroRing goal={goal.kcal} kind="kcal" size={RING_SIZE} value={eaten.kcal} />
          <MacroRing goal={goal.protein} kind="protein" size={RING_SIZE} value={eaten.protein} />
        </Pressable>
      </Card>

      <WeekProgressCard data={progress} />

      {/* Eine Trainings-Aktion nur, wenn es etwas zu tun gibt: Training fortsetzen oder geplantes starten. */}
      {active ? (
        <Button
          icon="▶"
          label="Training fortsetzen"
          onPress={() => router.push({ pathname: '/workout/[id]', params: { id: String(active.id) } })}
        />
      ) : todayPlan ? (
        <Button icon="▶" label={`Heute starten: ${todayPlan.dayName}`} onPress={() => startDay(todayPlan.dayId)} />
      ) : null}

      <MusclesCard data={progress} />

      <View style={styles.row}>
        <StatTile
          label="Gewicht"
          onPress={() => router.push('/body-entry')}
          sub={weight ? 'Tippen zum Eintragen' : 'Noch keine Messung'}
          value={weight ? `${weight.value} kg` : '-'}
        />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  rings: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center' },
  row: { flexDirection: 'row' },
});
