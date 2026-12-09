import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { HeroCard, StatFooter } from '@/components/ui/HeroCard';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { ampel, colors, spacing } from '@/constants/theme';
import { ICONS } from '@/features/quick-actions/icons';
import { useStartPlanDay } from '@/features/workout/hooks/useStartPlanDay';
import { todaysPlanDay, trainingDays } from '../logic';
import type { WeekData } from '../useWeek';
import { WeekStrip } from './WeekStrip';

/**
 * Wochen-Hero des Training-Tabs im Stil des Ernährungstabs: Ring mit erledigten Einheiten, Wochenleiste,
 * Start-Button für das heutige Training und Kennzahlen unten. Tippen auf einen Tag öffnet die Planung.
 */
export function WeekCard({ data }: { data: WeekData }) {
  const router = useRouter();
  const startDay = useStartPlanDay();
  const todayPlan = todaysPlanDay(data.week);
  const planned = data.schedule.length;
  const trainings = trainingDays(data.schedule);
  const met = data.goal > 0 && data.doneCount >= data.goal;
  const tone = met ? ampel.good : colors.accent;
  const missed = data.week.filter((d) => d.state === 'missed').length;
  const open = Math.max(0, data.goal - data.doneCount);

  const message =
    planned === 0
      ? 'Noch keine Woche geplant. Leg fest, an welchen Tagen du trainierst.'
      : trainings === 0
        ? 'Diese Woche sind nur Ruhetage geplant.'
        : met
          ? 'Wochenziel geschafft. Stark!'
          : todayPlan
            ? `Heute steht ${todayPlan.dayName} an.`
            : `Noch ${open} ${open === 1 ? 'Einheit' : 'Einheiten'} bis zum Wochenziel.`;

  return (
    <HeroCard glow={tone}>
      <View style={styles.top}>
        <ProgressRing color={tone} colorFrom={met ? '#BBF7D0' : '#E6FF8F'} ratio={data.goal > 0 ? data.doneCount / data.goal : 0} size={112} stroke={12}>
          <SymbolView name={met ? ICONS.check : ICONS.exercise} size={16} tintColor={colors.accent} />
          <Text style={styles.ringValue}>
            {data.doneCount}
            <Text style={styles.ringGoal}>/{data.goal}</Text>
          </Text>
        </ProgressRing>
        <View style={styles.text}>
          <Text style={styles.overline}>Diese Woche</Text>
          <Text style={styles.message}>{message}</Text>
          <Button label="Woche planen" onPress={() => router.push('/week-plan')} size="sm" variant="tertiary" />
        </View>
      </View>

      {data.week.length > 0 && <WeekStrip week={data.week} onPressDay={() => router.push('/week-plan')} />}

      {todayPlan && <Button icon="▶" label={`Heute: ${todayPlan.dayName} starten`} onPress={() => startDay(todayPlan.dayId)} />}

      <StatFooter
        stats={[
          { label: 'Erledigt', value: String(data.doneCount), color: data.doneCount > 0 ? tone : undefined },
          { label: 'Offen', value: String(open) },
          { label: 'Verpasst', value: String(missed), color: missed > 0 ? ampel.bad : undefined },
        ]}
      />
    </HeroCard>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  ringValue: { color: colors.text, fontSize: 26, fontWeight: '800', fontVariant: ['tabular-nums'], lineHeight: 30 },
  ringGoal: { color: colors.textMuted, fontSize: 15, fontWeight: '600' },
  text: { flex: 1, gap: spacing.xs, alignItems: 'flex-start' },
  overline: { color: colors.textMuted, fontSize: 11, fontWeight: '600', letterSpacing: 0.5, textTransform: 'uppercase' },
  message: { color: colors.text, fontSize: 15, fontWeight: '600', lineHeight: 21 },
});
