import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useCallback } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { SheetGrabber } from '@/components/ui/SheetGrabber';
import { colors, radius, spacing } from '@/constants/theme';
import { ICONS } from '@/features/quick-actions/icons';
import { WEEKDAY_LONG } from '@/features/schedule/logic';
import {
  listPlanDayOptions,
  listSchedule,
  setScheduled,
  type PlanDayOption,
  type ScheduleChoice,
  type ScheduledDay,
} from '@/features/schedule/repository';
import { useFocusLoad } from '@/hooks/useFocusLoad';

type Loaded = { options: PlanDayOption[]; schedule: ScheduledDay[] };

export default function ScheduleDayScreen() {
  const router = useRouter();
  const db = useSQLiteContext();
  const { weekday: param } = useLocalSearchParams<{ weekday: string }>();
  const weekday = Math.min(6, Math.max(0, Number(param) || 0));

  const load = useCallback(
    async (): Promise<Loaded> => ({ options: await listPlanDayOptions(db), schedule: await listSchedule(db) }),
    [db],
  );
  const { options, schedule } = useFocusLoad<Loaded>({ options: [], schedule: [] }, load);
  const current = schedule.find((s) => s.weekday === weekday) ?? null;

  const choose = async (choice: ScheduleChoice) => {
    await setScheduled(db, weekday, choice);
    router.back();
  };

  return (
    <ScrollView contentContainerStyle={styles.content} style={styles.screen}>
      <Stack.Screen options={{ title: WEEKDAY_LONG[weekday] }} />
      <SheetGrabber />
      <Option
        icon={ICONS.rest}
        meta="Erholung, zählt nicht zum Wochenziel"
        name="Ruhetag"
        onPress={() => choose({ kind: 'rest' })}
        selected={current?.kind === 'rest'}
      />
      <Option
        icon={ICONS.exercise}
        meta="Was du trainierst, entscheidest du an dem Tag"
        name="Training ohne festen Plan"
        onPress={() => choose({ kind: 'training', dayId: null })}
        selected={current?.kind === 'training' && current.dayId === null}
      />
      {options.length > 0 && <Text style={styles.hint}>Oder einen Tag aus deinen Plänen:</Text>}
      {options.map((o) => (
        <Option
          key={o.dayId}
          icon={ICONS.exercise}
          meta={`${o.planName}  ·  ${o.exerciseCount} Übungen`}
          name={o.dayName}
          onPress={() => choose({ kind: 'training', dayId: o.dayId })}
          selected={current?.dayId === o.dayId}
        />
      ))}
    </ScrollView>
  );
}

type OptionProps = {
  icon: SymbolViewProps['name'];
  name: string;
  meta: string;
  selected: boolean;
  onPress: () => void;
};

function Option({ icon, name, meta, selected, onPress }: OptionProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.option, selected && styles.selected]}>
      <SymbolView name={icon} size={24} tintColor={selected ? colors.accent : colors.textMuted} />
      <View style={styles.optionText}>
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.meta}>{meta}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingTop: 0, gap: spacing.md, paddingBottom: spacing.xxl },
  hint: { color: colors.textMuted, fontSize: 14, lineHeight: 20 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    minHeight: 64,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  selected: { borderColor: colors.accent },
  optionText: { flex: 1, gap: 2 },
  name: { color: colors.text, fontSize: 16, fontWeight: '600' },
  meta: { color: colors.textMuted, fontSize: 13 },
});
