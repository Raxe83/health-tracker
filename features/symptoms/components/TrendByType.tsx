import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';

import { colors, radius, severityColor, spacing } from '@/constants/theme';
import { weekdayShort } from '@/utils/date';
import type { TypeTrend } from '../hooks/useSymptoms';

const HEIGHT = 96;
const SEGMENT_GAP = 2;
const MIN_SEGMENT = 6;

/**
 * Ein Diagramm, eine Säule pro Tag. Jedes Symptom ist ein eigener Abschnitt in der Säule, in der Ampelfarbe
 * seines Werts und so hoch wie der Wert. So bleibt ein Knie mit 5 neben einem Kopf mit 1 sichtbar getrennt,
 * statt dass der höhere Wert den anderen überdeckt. Die Reihenfolge der Abschnitte ist von unten nach oben
 * wie in der Legende darunter. Symptome ohne Eintrag im Zeitraum fehlen.
 */
export function TrendByType({ items }: { items: TypeTrend[] }) {
  const active = items.filter((i) => i.trend.some((d) => d.max !== null));
  if (active.length === 0) return <Text style={styles.empty}>Keine Einträge im Zeitraum.</Text>;

  const days = active[0].trend.map((d) => d.key);
  const dense = days.length > 7;
  const columns = days.map((key, dayIndex) => {
    const parts = active
      .map(({ type }, typeIndex) => ({ id: type.id, value: active[typeIndex].trend[dayIndex]?.max ?? null }))
      .filter((p): p is { id: number; value: number } => p.value !== null);
    return { key, parts, total: parts.reduce((sum, p) => sum + p.value, 0) };
  });
  // Die höchste Tagessumme füllt die Säule ganz, mindestens aber 10, damit eine einzelne 3 nicht riesig wird.
  const scale = Math.max(10, ...columns.map((c) => c.total));

  return (
    <View style={styles.wrap}>
      <View style={[styles.row, { gap: dense ? 3 : spacing.sm }]}>
        {columns.map(({ key, parts, total }, i) => {
          const gaps = Math.max(0, parts.length - 1) * SEGMENT_GAP;
          return (
            <View key={key} style={styles.column}>
              <View style={[styles.track, { width: dense ? '80%' : '62%' }]}>
                {/* column-reverse: der erste Abschnitt sitzt unten. */}
                <Animated.View entering={FadeInUp.delay(i * 25).duration(300)} style={styles.stack}>
                  {parts.map((p) => (
                    <View
                      key={p.id}
                      style={[
                        styles.segment,
                        { height: Math.max(MIN_SEGMENT, (p.value / scale) * (HEIGHT - gaps)), backgroundColor: severityColor(p.value) },
                      ]}
                    />
                  ))}
                </Animated.View>
              </View>
              <Text style={[styles.value, dense && styles.small]}>{parts.length > 0 ? Math.max(...parts.map((p) => p.value)) : '-'}</Text>
              <Text numberOfLines={1} style={[styles.label, dense && styles.small]}>
                {weekdayShort(key)}
              </Text>
            </View>
          );
        })}
      </View>
      <Text style={styles.legend}>
        Von unten nach oben: {active.map((a) => a.type.name).join(', ')}. Die Zahl ist der höchste Wert des Tages.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  row: { flexDirection: 'row' },
  column: { flex: 1, alignItems: 'center', gap: spacing.xs },
  track: {
    height: HEIGHT,
    justifyContent: 'flex-end',
    borderRadius: radius.md,
    backgroundColor: colors.surfaceRaised,
    overflow: 'hidden',
  },
  stack: { flexDirection: 'column-reverse', gap: SEGMENT_GAP, padding: 0 },
  segment: { width: '100%', borderRadius: radius.sm },
  value: { color: colors.text, fontSize: 13, fontWeight: '700', fontVariant: ['tabular-nums'] },
  label: { color: colors.textMuted, fontSize: 12 },
  small: { fontSize: 10 },
  legend: { color: colors.textMuted, fontSize: 12, lineHeight: 17 },
  empty: { color: colors.textMuted, fontSize: 14 },
});
