import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { useProgress } from '@/features/progress/useProgress';
import { ICONS } from '@/features/quick-actions/icons';
import { colors } from '@/constants/theme';
import { todaysPlanDay } from '@/features/schedule/logic';
import { useWeek } from '@/features/schedule/useWeek';
import { useStartPlanDay } from '@/features/workout/hooks/useStartPlanDay';
import { DayOverview } from './DayOverview';
import { StatTile } from './StatTile';
import type { DashboardData } from './useDashboard';

/** Kennzahlen des Tages: Ernährung und Muskeln frei um den Körper, Trainingswoche mit Start-Button, Gewicht. */
export function TodayDashboard({ data }: { data: DashboardData }) {
  const router = useRouter();
  const { eaten, goal, weight, active } = data;
  const progress = useProgress();
  const week = useWeek();
  const startDay = useStartPlanDay();
  const todayPlan = todaysPlanDay(week.week);

  return (
    <>
      <DayOverview eaten={eaten} goal={goal} progress={progress} />

      {/* Geplantes Training starten, solange keins läuft. Ein laufendes setzt der runde Button über dem Plus fort. */}
      {!active && todayPlan && (
        <Button icon="▶" label={`Heute starten: ${todayPlan.dayName}`} onPress={() => startDay(todayPlan.dayId)} />
      )}

      <View style={styles.row}>
        <StatTile
          icon={ICONS.body}
          label="Gewicht"
          onPress={() => router.push('/body-entry')}
          sub={weight ? 'Tippen für neue Messung' : 'Noch keine Messung'}
          value={weight ? `${String(weight.value).replace('.', ',')} kg` : '-'}
        />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
});
