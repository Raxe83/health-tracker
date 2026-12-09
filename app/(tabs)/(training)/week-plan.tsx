import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { SymbolView } from 'expo-symbols';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { colors, radius, spacing } from '@/constants/theme';
import { ICONS } from '@/features/quick-actions/icons';
import { WEEKDAY_LONG, type WeekDay } from '@/features/schedule/logic';
import { clearSchedule, type ScheduledDay } from '@/features/schedule/repository';
import { useWeek } from '@/features/schedule/useWeek';

export default function WeekPlanScreen() {
  const router = useRouter();
  const db = useSQLiteContext();
  const data = useWeek();

  const clearAll = async () => {
    await clearSchedule(db);
    router.back();
  };

  return (
    <ScrollView contentContainerStyle={styles.content} style={styles.screen}>
      <Text style={styles.hint}>
        Tippe auf einen Wochentag und wähle Training oder Ruhetag. Jede Auswahl wird sofort gespeichert. Das Wochenziel
        richtet sich nach der Zahl der Trainingstage.
      </Text>
      {data.week.map((day) => (
        <Pressable
          key={day.weekday}
          accessibilityRole="button"
          onPress={() => router.push({ pathname: '/schedule-day', params: { weekday: String(day.weekday) } })}
          style={[styles.row, day.isToday && styles.rowToday]}>
          <DayIcon day={day} />
          <View style={styles.rowText}>
            <Text style={styles.weekday}>{WEEKDAY_LONG[day.weekday]}</Text>
            <Text style={day.scheduled?.kind === 'training' ? styles.plan : styles.rest}>{describe(day)}</Text>
          </View>
          <Text style={styles.chevron}>›</Text>
        </Pressable>
      ))}
      {data.schedule.length > 0 && <Button label="Woche leeren" onPress={clearAll} variant="secondary" />}
    </ScrollView>
  );
}

const trainingLabel = (s: ScheduledDay) => (s.dayName ? `${s.planName} · ${s.dayName}` : 'Training ohne festen Plan');

function describe(day: WeekDay): string {
  if (day.scheduled?.kind === 'training') return trainingLabel(day.scheduled);
  return day.scheduled || day.state === 'rest' ? 'Ruhetag' : 'Noch nicht festgelegt';
}

function DayIcon({ day }: { day: WeekDay }) {
  const training = day.scheduled?.kind === 'training';
  const rest = !training && (day.scheduled !== null || day.state === 'rest');
  return (
    <View style={[styles.icon, training && styles.iconTraining]}>
      {(training || rest) && (
        <SymbolView
          name={training ? ICONS.exercise : ICONS.rest}
          size={22}
          tintColor={training ? colors.onAccent : colors.textMuted}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  hint: { color: colors.textMuted, fontSize: 14, lineHeight: 20 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 64,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  rowToday: { borderColor: colors.accent },
  rowText: { flex: 1, gap: 2 },
  icon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceRaised,
  },
  iconTraining: { backgroundColor: colors.accent },
  weekday: { color: colors.text, fontSize: 16, fontWeight: '600' },
  plan: { color: colors.accent, fontSize: 14 },
  rest: { color: colors.textMuted, fontSize: 14 },
  chevron: { color: colors.textMuted, fontSize: 28 },
});
