import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, severityColor, spacing } from '@/constants/theme';
import { formatDay, formatTime } from '@/utils/date';
import type { SymptomLog } from '../types';

const SIDE_LABEL = { left: 'links', right: 'rechts', both: 'beidseitig' } as const;

type Props = {
  log: SymptomLog;
  onPress: () => void;
  showDay?: boolean;
};

export function LogItem({ log, onPress, showDay = true }: Props) {
  const meta = [
    showDay ? formatDay(log.loggedAt) : null,
    formatTime(log.loggedAt),
    log.side ? SIDE_LABEL[log.side] : null,
  ]
    .filter(Boolean)
    .join('  ·  ');

  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.item}>
      <View style={[styles.badge, { backgroundColor: severityColor(log.severity) }]}>
        <Text style={styles.badgeText}>{log.severity}</Text>
      </View>
      <View style={styles.body}>
        <Text style={styles.title}>{log.typeName}</Text>
        <Text style={styles.meta}>{meta}</Text>
        {log.note ? (
          <Text numberOfLines={2} style={styles.note}>
            {log.note}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  item: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  badge: { width: 44, height: 44, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: colors.onAccent, fontSize: 18, fontWeight: '600' },
  body: { flex: 1, gap: 2 },
  title: { color: colors.text, fontSize: 16, fontWeight: '600' },
  meta: { color: colors.textMuted, fontSize: 13 },
  note: { color: colors.text, fontSize: 14, marginTop: spacing.xs },
});
