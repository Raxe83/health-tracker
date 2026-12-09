import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { KeyboardForm } from '@/components/ui/KeyboardForm';
import { colors, radius, spacing } from '@/constants/theme';
import { ICONS } from '@/features/quick-actions/icons';
import { describeSchedule, type Reminder } from '@/features/reminders/logic';
import { ensurePermission, type NotificationState } from '@/features/reminders/notifications';
import { listReminders } from '@/features/reminders/repository';
import { useFocusLoad } from '@/hooks/useFocusLoad';

export default function RemindersScreen() {
  const router = useRouter();
  const db = useSQLiteContext();
  const load = useCallback(() => listReminders(db), [db]);
  const reminders = useFocusLoad<Reminder[]>([], load);
  const check = useCallback(() => ensurePermission(false), []);
  const permission = useFocusLoad<NotificationState>('ok', check);

  return (
    <KeyboardForm footer={<Button label="Neue Erinnerung" onPress={() => router.push('/reminder-form')} />}>
      {permission === 'denied' && reminders.length > 0 && (
        <Card>
          <Text style={styles.warning}>Benachrichtigungen sind für die App ausgeschaltet.</Text>
          <Button label="Einstellungen öffnen" onPress={() => Linking.openSettings()} variant="secondary" />
        </Card>
      )}
      {permission === 'unavailable' && (
        <Text style={styles.warning}>
          Benachrichtigungen gehen in dieser App-Version nicht. Abhaken funktioniert trotzdem, für Push brauchst du einen eigenen Build.
        </Text>
      )}
      {reminders.length === 0 && (
        <EmptyState
          body="Zum Beispiel Kreatin jeden Tag um 09:00 oder Dehnen nach dem Training. Heute Fälliges hakst du auf der Startseite ab."
          icon={ICONS.reminders}
          title="Noch keine Erinnerungen"
        />
      )}
      {reminders.map((r) => (
        <Pressable
          key={r.id}
          onPress={() => router.push({ pathname: '/reminder-form', params: { id: String(r.id) } })}
          style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
          <View style={styles.flex}>
            <Text style={styles.title}>{r.title}</Text>
            <Text style={styles.hint}>{describeSchedule(r)}</Text>
          </View>
          {!r.isActive && <Text style={styles.hint}>Pausiert</Text>}
        </Pressable>
      ))}
    </KeyboardForm>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 64, padding: spacing.md,
    borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface,
  },
  pressed: { opacity: 0.8 },
  flex: { flex: 1, gap: 2 },
  title: { color: colors.text, fontSize: 16, fontWeight: '600' },
  hint: { color: colors.textMuted, fontSize: 13, lineHeight: 18 },
  warning: { color: colors.danger, fontSize: 14, lineHeight: 20 },
});
