import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ProgressFill } from '@/components/ui/ProgressFill';
import { SheetGrabber } from '@/components/ui/SheetGrabber';
import { ampel, colors, radius, spacing, typography } from '@/constants/theme';
import { toast } from '@/features/feedback/feedback';
import { timeLabel } from '@/features/reminders/logic';
import { useTodayReminders } from '@/features/reminders/useTodayReminders';
import { useLeaveModal } from '@/hooks/useLeaveModal';

const CHECK = { ios: 'checkmark', android: 'check', web: 'check' } as const;

/** Sheet hinter dem Glocken-Button: die heute fälligen Erinnerungen zum Abhaken. */
export default function RemindersTodaySheet() {
  const leave = useLeaveModal();
  const { due, isDone, toggle } = useTodayReminders();
  const doneCount = due.filter((r) => isDone(r.id)).length;

  const press = async (id: number) => {
    const finishing = !isDone(id) && doneCount === due.length - 1;
    await toggle(id);
    if (finishing) toast.success('Alles erledigt für heute');
  };

  return (
    <View style={styles.content}>
      <SheetGrabber />
      <View style={styles.head}>
        <Text style={styles.title}>Erinnerungen heute</Text>
        <Text style={styles.sub}>{due.length === 0 ? 'Heute steht nichts an' : `${doneCount} von ${due.length} erledigt`}</Text>
      </View>
      {due.length > 0 && (
        <View style={styles.track}>
          <ProgressFill ratio={doneCount / due.length} style={styles.fill} />
        </View>
      )}

      {due.length === 0 && (
        <EmptyState
          body="Für heute sind keine Erinnerungen geplant. Neue legst du unter Erinnerungen an."
          compact
          icon={CHECK}
          title="Alles ruhig"
        />
      )}

      {due.map((r, i) => {
        const done = isDone(r.id);
        return (
          <Animated.View entering={FadeInDown.delay(50 * i).duration(240)} key={r.id}>
            <Pressable
              accessibilityLabel={r.title}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: done }}
              onPress={() => press(r.id)}
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
              <View style={[styles.box, done && styles.boxOn]}>
                {done && <SymbolView name={CHECK} size={16} tintColor={colors.bg} />}
              </View>
              <View style={styles.text}>
                <Text numberOfLines={1} style={[styles.rowTitle, done && styles.off]}>
                  {r.title}
                </Text>
                {r.note ? (
                  <Text numberOfLines={1} style={styles.sub}>
                    {r.note}
                  </Text>
                ) : null}
              </View>
              <Text style={styles.time}>{timeLabel(r.hour, r.minute)}</Text>
            </Pressable>
          </Animated.View>
        );
      })}

      <Button label="Alle Erinnerungen verwalten" onPress={() => leave('/reminders')} size="sm" variant="tertiary" />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, paddingTop: 0, gap: spacing.sm, paddingBottom: spacing.xl },
  head: { gap: 2 },
  title: { ...typography.h2, color: colors.text },
  sub: { ...typography.caption, color: colors.textMuted },
  track: { height: 6, borderRadius: radius.pill, backgroundColor: colors.surfaceRaised, overflow: 'hidden', marginBottom: spacing.sm },
  fill: { borderRadius: radius.pill, backgroundColor: ampel.good },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 56,
    paddingHorizontal: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceRaised,
  },
  pressed: { opacity: 0.7 },
  box: {
    width: 26,
    height: 26,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxOn: { backgroundColor: ampel.good, borderColor: ampel.good },
  text: { flex: 1, gap: 2 },
  rowTitle: { ...typography.bodyStrong, color: colors.text },
  off: { color: colors.textMuted, textDecorationLine: 'line-through' },
  time: { ...typography.caption, color: colors.textSubtle, fontVariant: ['tabular-nums'] },
});
