import { useState } from 'react';
import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';

import { colors, spacing } from '@/constants/theme';

export type LinePoint = { label: string; value: number };

type Props = {
  points: LinePoint[];
  unit: string;
  color?: string;
  height?: number;
};

const PAD = 8;

const fmt = (n: number) => (Math.round(n * 10) / 10).toString().replace('.', ',');

/** Einfacher Linienverlauf mit Min/Max-Beschriftung und erstem und letztem Datum. */
export function LineChart({ points, unit, color = colors.accent, height = 140 }: Props) {
  const [width, setWidth] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  if (points.length === 0) return <Text style={styles.empty}>Noch keine Daten.</Text>;

  const values = points.map((p) => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const innerW = Math.max(width - PAD * 2, 1);
  const innerH = height - PAD * 2;
  const x = (i: number) => PAD + (points.length === 1 ? innerW / 2 : (i / (points.length - 1)) * innerW);
  const y = (v: number) => PAD + innerH - ((v - min) / span) * innerH;
  const path = points.map((p, i) => `${x(i)},${y(p.value)}`).join(' ');

  return (
    <View>
      <View onLayout={onLayout} style={{ height }}>
        {width > 0 && (
          <Svg height={height} width={width}>
            <Line stroke={colors.border} strokeWidth={1} x1={PAD} x2={width - PAD} y1={y(max)} y2={y(max)} />
            <Line stroke={colors.border} strokeWidth={1} x1={PAD} x2={width - PAD} y1={y(min)} y2={y(min)} />
            {points.length > 1 && <Polyline fill="none" points={path} stroke={color} strokeLinejoin="round" strokeWidth={3} />}
            {points.map((p, i) => (
              <Circle key={`${p.label}-${i}`} cx={x(i)} cy={y(p.value)} fill={color} r={points.length > 30 ? 2 : 4} />
            ))}
          </Svg>
        )}
      </View>
      <View style={styles.row}>
        <Text style={styles.label}>{points[0].label}</Text>
        <Text style={styles.range}>
          {fmt(min)} bis {fmt(max)} {unit}
        </Text>
        <Text style={styles.label}>{points[points.length - 1].label}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { color: colors.textMuted, fontSize: 14 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.xs },
  label: { color: colors.textMuted, fontSize: 12 },
  range: { color: colors.text, fontSize: 12, fontWeight: '600' },
});
