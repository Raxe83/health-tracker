import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, Vibration, View } from 'react-native';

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

/**
 * Satzzeile als Tabelle: Nummer, Gewicht, Wiederholungen, geschätztes 1RM und Haken.
 * Der Haken ist schlicht, beim nächsten Satz hell umrandet und erst nach dem Abhaken grün.
 * Ist die Tastatur offen, schließt der erste Tipp auf den Haken nur die Tastatur. So wird beim Ändern
 * eines Werts nicht aus Versehen der Satz abgehakt.
 */
export function SetRow({ set, active, onPatch, onDone }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [endAt, setEndAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const isTime = set.mode === 'time';
  const isWeight = set.mode === 'weight_reps';
  const running = endAt !== null;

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
    // Erst die Eingabe beenden: ein Tipp neben das Feld soll den Satz nicht abhaken.
    if (Keyboard.isVisible()) {
      Keyboard.dismiss();
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (set.done) {
      onPatch({ done: false });
    } else {
      // Auch ein laufender Zeit-Satz lässt sich direkt abhaken, ohne die Zeit abzuwarten.
      setEndAt(null);
      onPatch({ done: true });
      onDone();
    }
  };

  /** Zeit-Satz: Countdown starten oder stoppen. */
  const toggleTimer = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (running) {
      setEndAt(null);
      return;
    }
    const current = Date.now();
    setNow(current);
    setEndAt(current + set.reps * 1000);
  };

  const remaining = endAt === null ? 0 : Math.max(0, Math.ceil((endAt - now) / 1000));
  const oneRm = isWeight ? estimateOneRepMax(set.weight, set.reps) : null;
  const next = active && !set.done;
  const dim = set.done && !active;

  return (
    <View style={styles.wrap}>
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
        {isTime &&
          (set.done ? (
            <Text style={styles.oneRm}>Sek.</Text>
          ) : (
            <Pressable
              accessibilityLabel={running ? 'Zeit stoppen' : 'Zeit starten'}
              accessibilityRole="button"
              onPress={toggleTimer}
              style={[styles.timer, running && styles.timerRunning]}>
              <Text style={[styles.timerText, running && styles.timerTextRunning]}>{running ? '■' : '▶'}</Text>
            </Pressable>
          ))}

        <Pressable
          accessibilityLabel={set.done ? 'Satz zurücksetzen' : 'Satz erledigt'}
          accessibilityRole="button"
          accessibilityState={{ checked: set.done }}
          onPress={press}
          style={[styles.action, next && styles.actionNext, set.done && styles.actionDone]}>
          <Text style={[styles.actionText, next && styles.actionTextNext, set.done && styles.actionTextDone]}>
            ✓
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
      <Text style={[styles.head, styles.oneRmHead]}>{mode === 'weight_reps' ? '1RM' : mode === 'time' ? 'TIMER' : ''}</Text>
      <View style={styles.actionSpace} />
    </View>
  );
}

const ROW_HEIGHT = 40;

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs + 2 },
  tile: {
    height: ROW_HEIGHT,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileActive: { backgroundColor: colors.borderStrong },
  indexTile: { width: 36 },
  input: { flex: 1, color: colors.text, fontSize: 16, fontWeight: '600', textAlign: 'center', paddingVertical: 0 },
  value: { color: colors.text, fontSize: 16, fontWeight: '600' },
  valueDim: { color: colors.textMuted },
  dot: { position: 'absolute', top: 3, right: 3, width: 8, height: 8, borderRadius: 4 },
  head: { color: colors.textMuted, fontSize: 11, textAlign: 'center' },
  oneRm: { width: 44, color: colors.textMuted, fontSize: 13, textAlign: 'center' },
  oneRmHead: { width: 44 },
  timer: {
    width: 44,
    height: ROW_HEIGHT,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceRaised,
  },
  timerRunning: { backgroundColor: colors.accent },
  timerText: { color: colors.textMuted, fontSize: 14 },
  timerTextRunning: { color: colors.onAccent },
  // Der Haken steht mit etwas Abstand, damit er beim Tippen ins Feld nicht erwischt wird.
  action: {
    width: ROW_HEIGHT,
    height: ROW_HEIGHT,
    marginLeft: spacing.xs,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionSpace: { width: ROW_HEIGHT + spacing.xs },
  actionNext: { borderWidth: 1.5, borderColor: colors.text, backgroundColor: colors.surfaceRaised },
  actionDone: { borderColor: colors.success, backgroundColor: colors.success },
  actionText: { color: colors.textMuted, fontSize: 18, fontWeight: '700' },
  actionTextNext: { color: colors.text },
  actionTextDone: { color: colors.onAccent },
  scales: { gap: spacing.sm, padding: spacing.sm, borderRadius: radius.sm, backgroundColor: colors.surfaceRaised },
});
