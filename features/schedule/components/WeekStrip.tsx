import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ampel, colors, spacing } from '@/constants/theme';
import { ICONS } from '@/features/quick-actions/icons';
import { WEEKDAY_SHORT, type DayState, type WeekDay } from '../logic';

type Props = { week: WeekDay[]; onPressDay?: (day: WeekDay) => void };

/** Sieben Tage der Woche: erledigt (Haken), Training (Hantel), verpasst (Hantel rot), Ruhetag (Mond). */
export function WeekStrip({ week, onPressDay }: Props) {
  return (
    <View style={styles.row}>
      {week.map((day) => (
        <Pressable
          key={day.key}
          accessibilityLabel={`${WEEKDAY_SHORT[day.weekday]}: ${STATE_LABEL[day.state]}`}
          disabled={!onPressDay}
          onPress={() => onPressDay?.(day)}
          style={styles.cell}>
          <Text style={[styles.label, day.isToday && styles.labelToday]}>{WEEKDAY_SHORT[day.weekday]}</Text>
          <View
            style={[
              styles.circle,
              day.state === 'planned' && styles.planned,
              day.state === 'done' && styles.done,
              day.state === 'extra' && styles.extra,
              day.state === 'missed' && styles.missed,
              day.isToday && styles.today,
            ]}>
            <DayMark state={day.state} />
          </View>
          <Text numberOfLines={1} style={styles.name}>
            {day.scheduled?.kind === 'training' ? (day.scheduled.dayName ?? 'Training') : day.state === 'rest' ? 'Ruhe' : ''}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const STATE_LABEL: Record<DayState, string> = {
  done: 'Training erledigt',
  extra: 'Training erledigt',
  planned: 'Training geplant',
  missed: 'Training verpasst',
  rest: 'Ruhetag',
  open: 'Noch nicht geplant',
};

function DayMark({ state }: { state: DayState }) {
  if (state === 'open') return null;
  if (state === 'done' || state === 'extra') {
    return <Text style={[styles.mark, state === 'done' && styles.markDone]}>✓</Text>;
  }
  return (
    <SymbolView
      name={state === 'rest' ? ICONS.rest : ICONS.exercise}
      size={20}
      tintColor={state === 'rest' ? colors.textMuted : state === 'missed' ? ampel.bad : colors.accent}
    />
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.xs },
  cell: { flex: 1, alignItems: 'center', gap: spacing.xs, minHeight: 72 },
  label: { color: colors.textMuted, fontSize: 12, fontWeight: '600' },
  labelToday: { color: colors.accent },
  circle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  planned: { borderColor: colors.accent },
  done: { backgroundColor: colors.accent, borderColor: colors.accent },
  extra: { borderColor: colors.accent },
  missed: { borderColor: ampel.bad, borderStyle: 'dashed' },
  today: { borderWidth: 3 },
  mark: { color: colors.accent, fontSize: 18, fontWeight: '700' },
  markDone: { color: colors.onAccent },
  name: { color: colors.textMuted, fontSize: 10, maxWidth: 44 },
});
