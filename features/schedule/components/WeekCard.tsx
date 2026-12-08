import { useRouter } from 'expo-router';
import { StyleSheet, Text } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { colors } from '@/constants/theme';
import { useStartPlanDay } from '@/features/workout/hooks/useStartPlanDay';
import { todaysPlanDay, trainingDays } from '../logic';
import type { WeekData } from '../useWeek';
import { WeekStrip } from './WeekStrip';

/** Wochenübersicht mit dem heutigen Training zum direkten Starten. Tippen auf den Kopf öffnet die Planung. */
export function WeekCard({ data }: { data: WeekData }) {
  const router = useRouter();
  const startDay = useStartPlanDay();
  const todayPlan = todaysPlanDay(data.week);
  const planned = data.schedule.length;

  return (
    <Card>
      <CardHeader
        action={
          <Button label="Planen" onPress={() => router.push('/week-plan')} size="sm" variant="tertiary" />
        }
        sub={
          planned === 0
            ? 'Noch keine Woche geplant'
            : trainingDays(data.schedule) === 0
              ? 'Nur Ruhetage geplant'
              : `${data.doneCount} von ${data.goal} Einheiten`
        }
        title="Diese Woche"
      />
      {data.week.length > 0 && <WeekStrip week={data.week} onPressDay={() => router.push('/week-plan')} />}
      {planned === 0 && (
        <Text style={styles.sub}>Tippe auf Planen und lege fest, an welchen Tagen du trainierst.</Text>
      )}
      {todayPlan && (
        <Button
          icon="▶"
          label={`Heute: ${todayPlan.dayName} starten`}
          onPress={() => startDay(todayPlan.dayId)}
        />
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  sub: { color: colors.textMuted, fontSize: 14 },
});
