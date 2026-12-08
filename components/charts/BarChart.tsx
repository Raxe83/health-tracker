import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '@/constants/theme';

export type Bar = {
  key: string;
  label: string;
  value: number | null;
  color: string;
  /** Punkt unter dem Balken, z. B. für Trainingstage. */
  marker?: boolean;
  /** Text über dem Balken, Standard ist der gerundete Wert. */
  display?: string;
};

type Props = { bars: Bar[]; max: number; height?: number; showLabels?: boolean };

/** Balkendiagramm mit gleich breiten Spalten. Höhe richtet sich nach `max`. */
export function BarChart({ bars, max, height = 96, showLabels = true }: Props) {
  const top = max > 0 ? max : 1;
  return (
    <View style={styles.row}>
      {bars.map((bar) => (
        <View key={bar.key} style={styles.column}>
          {showLabels && <Text style={styles.value}>{bar.value === null ? '' : (bar.display ?? Math.round(bar.value))}</Text>}
          <View style={[styles.track, { height }]}>
            {bar.value !== null && bar.value > 0 && (
              <View
                style={[styles.bar, { height: Math.max(4, (bar.value / top) * height), backgroundColor: bar.color }]}
              />
            )}
          </View>
          <View style={[styles.marker, bar.marker && styles.markerOn]} />
          <Text numberOfLines={1} style={styles.label}>
            {bar.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 2 },
  column: { flex: 1, alignItems: 'center', gap: spacing.xs },
  value: { color: colors.text, fontSize: 11, fontWeight: '600', minHeight: 14 },
  track: { width: '100%', justifyContent: 'flex-end', alignItems: 'center' },
  bar: { width: '75%', borderRadius: radius.sm },
  marker: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'transparent' },
  markerOn: { backgroundColor: colors.accent },
  label: { color: colors.textMuted, fontSize: 10 },
});
