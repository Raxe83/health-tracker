import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, Vibration, View } from 'react-native';

import { ScaleRow } from '@/components/ui/ScaleRow';
import { colors, radius, severityColor, spacing } from '@/constants/theme';
import { formatClock } from '../format';
import type { SetPatch, WorkoutSet } from '../types';

const RPE_VALUES = [6, 7, 8, 9, 10];
const PAIN_VALUES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

type Props = {
  set: WorkoutSet;
  /** Der nächste offene Satz wird hervorgehoben. */
  active: boolean;
  onPatch: (patch: SetPatch) => void;
  /** Wird beim Abhaken aufgerufen, um z. B. den Pausentimer zu starten. */
  onDone: () => void;
};

/** Geschätztes Maximalgewicht für eine Wiederholung (Epley-Formel). */
export const estimateOneRepMax = (weight: number | null, reps: number): number | null =>
  weight && weight > 0 ? Math.round(weight * (1 + reps / 30) * 2) / 2 : null;

const formatNumber = (value: number) => String(value).replace('.', ',');
const parseNumber = (text: string) => {
  const n = parseFloat(text.replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};

export function SetRow({ set, active, onPatch, onDone }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [endAt, setEndAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const isTime = set.mode === 'time';
  const isWeight = set.mode === 'weight_reps';
  const running = endAt !== null;

  const complete = () => {
    onPatch({ done: true });
    onDone();
  };

  // Zeit-Satz: bei null vibrieren, Satz abhaken und Pause starten.
  useEffect(() => {
    if (endAt === null) return;
    const interval = setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= endAt) {
        Vibration.vibrate([0, 300, 150, 300]);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setEndAt(null);
        onPatch({ done: true });
        onDone();
      }
    }, 250);
    return () => clearInterval(interval);
    // onPatch und onDone ändern sich bei jedem Rendern, der Timer hängt nur an endAt.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endAt]);

  const press = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (set.done) {
      onPatch({ done: false });
    } else if (isTime && running) {
      setEndAt(null);
    } else if (isTime) {
      const current = Date.now();
      setNow(current);
      setEndAt(current + set.reps * 1000);
    } else {
      complete();
    }
  };

  const remaining = endAt === null ? 0 : Math.max(0, Math.ceil((endAt - now) / 1000));
  const oneRm = isWeight ? estimateOneRepMax(set.weight, set.reps) : null;
  const dim = set.done && !active;

  return (
    <View style={[styles.wrap, active && styles.wrapActive]}>
      <View style={styles.row}>
        <Pressable
          accessibilityLabel="RPE und Schmerz"
          onPress={() => setExpanded(!expanded)}
          style={[styles.tile, styles.indexTile, active && styles.tileActive]}>
          <Text style={[styles.value, dim && styles.valueDim]}>{set.setIndex + 1}</Text>
          {set.pain > 0 && <View style={[styles.dot, { backgroundColor: severityColor(set.pain) }]} />}
        </Pressable>

        {isWeight && (
          <TextInput
            defaultValue={set.weight === null ? '' : formatNumber(set.weight)}
            keyboardType="decimal-pad"
            onChangeText={(t) => onPatch({ weight: parseNumber(t) })}
            selectTextOnFocus
            style={[styles.tile, styles.input, active && styles.tileActive, dim && styles.valueDim]}
          />
        )}

        {running ? (
          <View style={[styles.tile, styles.input, styles.tileActive]}>
            <Text style={styles.value}>{formatClock(remaining)}</Text>
          </View>
        ) : (
          <TextInput
            defaultValue={String(set.reps)}
            keyboardType="number-pad"
            onChangeText={(t) => onPatch({ reps: Math.max(1, parseNumber(t) ?? 1) })}
            selectTextOnFocus
            style={[styles.tile, styles.input, active && styles.tileActive, dim && styles.valueDim]}
          />
        )}

        {isWeight && <Text style={styles.oneRm}>{oneRm === null ? '-' : formatNumber(oneRm)}</Text>}
        {isTime && <Text style={styles.oneRm}>Sek.</Text>}

        <Pressable
          accessibilityLabel={set.done ? 'Satz zurücksetzen' : isTime ? (running ? 'Zeit stoppen' : 'Zeit starten') : 'Satz erledigt'}
          accessibilityRole="button"
          onPress={press}
          style={[styles.action, active && !set.done && styles.actionActive, set.done && styles.actionDone]}>
          <Text style={[styles.actionText, (set.done || active) && styles.actionTextOn]}>
            {set.done ? '✓' : isTime ? (running ? '■' : '▶') : '✓'}
          </Text>
        </Pressable>
      </View>

      {expanded && (
        <View style={styles.scales}>
          <ScaleRow label="Anstrengung (RPE)" onChange={(v) => onPatch({ rpe: v })} value={set.rpe} values={RPE_VALUES} />
          <ScaleRow
            colorFor={severityColor}
            label="Schmerz während des Satzes"
            onChange={(v) => onPatch({ pain: v ?? 0 })}
            value={set.pain}
            values={PAIN_VALUES}
          />
        </View>
      )}
    </View>
  );
}

/** Spaltenköpfe passend zu den Zeilen. */
export function SetTableHeader({ mode }: { mode: WorkoutSet['mode'] }) {
  return (
    <View style={styles.row}>
      <Text style={[styles.head, styles.indexTile]}>#</Text>
      {mode === 'weight_reps' && <Text style={[styles.head, styles.input]}>KG</Text>}
      <Text style={[styles.head, styles.input]}>{mode === 'time' ? 'ZEIT' : 'WDH'}</Text>
      <Text style={styles.oneRm}>{mode === 'weight_reps' ? '1RM' : ''}</Text>
      <View style={styles.action} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm, borderRadius: radius.md },
  wrapActive: {},
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  tile: {
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileActive: { backgroundColor: colors.surfaceRaised },
  indexTile: { width: 48 },
  input: { flex: 1, color: colors.text, fontSize: 20, fontWeight: '600', textAlign: 'center' },
  value: { color: colors.text, fontSize: 20, fontWeight: '600' },
  valueDim: { color: colors.textMuted },
  dot: { position: 'absolute', top: 4, right: 4, width: 10, height: 10, borderRadius: 5 },
  head: { color: colors.textMuted, fontSize: 12, textAlign: 'center' },
  oneRm: { width: 52, color: colors.textMuted, fontSize: 15, textAlign: 'center' },
  action: { width: 52, height: 48, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  actionActive: { backgroundColor: colors.accent },
  actionDone: { backgroundColor: colors.accent },
  actionText: { color: colors.textMuted, fontSize: 24 },
  actionTextOn: { color: colors.onAccent },
  scales: { gap: spacing.md, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface },
});
