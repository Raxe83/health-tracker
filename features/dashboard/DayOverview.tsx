import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View, type GestureResponderEvent } from 'react-native';
import Svg from 'react-native-svg';

import { colors, spacing } from '@/constants/theme';
import type { Macros } from '@/features/nutrition/types';
import type { ProgressData } from '@/features/progress/useProgress';
import { BodyMap } from '@/features/training/components/BodyMap';
import { arc, arcLength, polar } from './overview/arcs';
import { colorOf, MACRO_KINDS, ratioOf, type Kind } from './overview/macros';
import { ProgressArc } from './overview/ProgressArc';

const STROKE = 18;
const ICON = 14;
// Unten beginnen beide Bögen und laufen an der Seite nach oben, oben und unten bleibt eine Lücke.
const START_LEFT = 115;
const END_LEFT = 245;
const SWEEP = END_LEFT - START_LEFT;

type Props = { eaten: Macros; goal: Macros; progress: ProgressData };

function Label({ kind, eaten, goal, align }: { kind: Kind; align: 'left' | 'right'; eaten: Macros; goal: Macros }) {
  const { name, unit } = MACRO_KINDS[kind];
  return (
    <View style={align === 'right' && styles.labelRight}>
      <Text style={[styles.big, { color: colorOf(eaten, goal, kind) }]}>{Math.round(eaten[kind])}</Text>
      <Text style={styles.sub}>
        von {Math.round(goal[kind])} {unit} {name}
      </Text>
    </View>
  );
}

/**
 * Ernährung und Training auf einen Blick, frei auf dem Hintergrund ohne Kachel.
 * Kalorien links und Protein rechts als dicke Bögen um den Körper, die sich von unten nach oben füllen.
 * Tippen auf den Körper öffnet die trainierten Muskeln, Tippen auf Bögen oder Zahlen die Ernährung.
 */
export function DayOverview({ eaten, goal, progress }: Props) {
  const router = useRouter();
  const [width, setWidth] = useState(0);

  const primary = [...progress.primary.keys()];
  const secondary = [...progress.secondary.keys()].filter((key) => !progress.primary.has(key));

  const c = width / 2;
  const r = c - STROKE / 2 - 1;
  const length = arcLength(r, SWEEP);
  const clearance = r - STROKE / 2 - 6;
  const bodyHeight = Math.round(clearance * 1.72);

  const sides: { kind: Kind; d: string; iconAt: number }[] = [
    { kind: 'kcal', d: arc(c, r, START_LEFT, END_LEFT, true), iconAt: START_LEFT + 6 },
    { kind: 'protein', d: arc(c, r, 180 - START_LEFT, 180 - END_LEFT, false), iconAt: 180 - START_LEFT - 6 },
  ];

  const onBody = () => router.push('/muscles-week');
  const onNutrition = () => router.push('/nutrition');

  const onPress = (e: GestureResponderEvent) => {
    const { locationX, locationY } = e.nativeEvent;
    if (Math.hypot(locationX - c, locationY - c) > clearance) onNutrition();
    else onBody();
  };

  return (
    <View onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}>
      {width > 0 && (
        <>
          <Pressable accessibilityLabel="Trainierte Muskeln und Ernährung" accessibilityRole="button" onPress={onPress} style={{ width, height: width }}>
            <Svg height={width} pointerEvents="none" style={StyleSheet.absoluteFill} width={width}>
              {sides.map((s, i) => (
                <ProgressArc
                  color={colorOf(eaten, goal, s.kind)}
                  d={s.d}
                  delay={i * 120}
                  key={s.kind}
                  length={length}
                  ratio={ratioOf(eaten, goal, s.kind)}
                  stroke={STROKE}
                />
              ))}
            </Svg>
            {sides.map((s) => {
              const p = polar(c, r, s.iconAt);
              const covered = ratioOf(eaten, goal, s.kind) * length > 24;
              return (
                <View key={s.kind} pointerEvents="none" style={[styles.icon, { left: p.x - ICON / 2, top: p.y - ICON / 2 }]}>
                  <SymbolView name={MACRO_KINDS[s.kind].icon} size={ICON} tintColor={covered ? colors.onAccent : colorOf(eaten, goal, s.kind)} />
                </View>
              );
            })}
            <View pointerEvents="none" style={styles.body}>
              <BodyMap height={bodyHeight} primary={primary} secondary={secondary} />
            </View>
          </Pressable>
          <Pressable accessibilityLabel="Ernährung öffnen" accessibilityRole="button" onPress={onNutrition} style={styles.labels}>
            <Label align="left" eaten={eaten} goal={goal} kind="kcal" />
            <Label align="right" eaten={eaten} goal={goal} kind="protein" />
          </Pressable>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  body: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  icon: { position: 'absolute', width: ICON, height: ICON, alignItems: 'center', justifyContent: 'center' },
  labels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: -spacing.lg },
  labelRight: { alignItems: 'flex-end' },
  big: { fontSize: 26, fontWeight: '800', fontVariant: ['tabular-nums'] },
  sub: { color: colors.textMuted, fontSize: 11 },
});
