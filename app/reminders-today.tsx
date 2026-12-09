import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ampel, colors, spacing, typography } from '@/constants/theme';
import { timeLabel } from './logic';
import { useTodayReminders } from './useTodayReminders';

/** Dezente Checkliste der heutigen Erinnerungen ohne Karte. Ohne Erinnerungen bleibt sie unsichtbar. */
export function ReminderCard() {
  const router = useRouter();
  const { total, due, isDone, toggle } = useTodayReminders();
  if (total === 0) return null;
  const doneCount = due.filter((r) => isDone(r.id)).length;
  const status = due.length === 0 ? 'heute nichts' : `${doneCount} von ${due.length}`;

  return (
    <View style={styles.wrap}>
      <View style={styles.head}>
        <Text style={styles.heading}>Erinnerungen · {status}</Text>
        <Pressable accessibilityRole="button" hitSlop={12} onPress={() => router.push('/reminders')}>
          <Text style={styles.link}>Alle</Text>
        </Pressable>
      </View>
      {due.map((r) => {
        const done = isDone(r.id);
        return (
          <Pressable
            accessibilityLabel={r.title}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: done }}
            key={r.id}
            onPress={() => toggle(r.id)}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
            <View style={[styles.box, done && styles.boxOn]}>{done && <Text style={styles.tick}>✓</Text>}</View>
            <Text numberOfLines={1} style={[styles.title, done && styles.off]}>
              {r.title}
              {r.note ? <Text style={styles.note}>  {r.note}</Text> : null}
            </Text>
            <Text style={styles.time}>{timeLabel(r.hour, r.minute)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: spacing.xs },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heading: { ...typography.caption, color: colors.textSubtle },
  link: { ...typography.caption, color: colors.textMuted },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 40 },
  pressed: { opacity: 0.7 },
  box: {
    width: 18, height: 18, borderRadius: 5, borderWidth: 1.5, borderColor: colors.borderStrong,
    alignItems: 'center', justifyContent: 'center',
  },
  boxOn: { backgroundColor: ampel.good, borderColor: ampel.good },
  tick: { color: colors.bg, fontSize: 12, lineHeight: 15, fontWeight: '800' },
  title: { flex: 1, color: colors.textMuted, fontSize: 14 },
  off: { color: colors.textSubtle, textDecorationLine: 'line-through' },
  note: { color: colors.textSubtle, fontSize: 12 },
  time: { ...typography.caption, color: colors.textSubtle, fontVariant: ['tabular-nums'] },
});
