import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Keyboard, Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { FormInput } from '@/components/ui/FormInput';
import { KeyboardForm } from '@/components/ui/KeyboardForm';
import { colors, radius, spacing } from '@/constants/theme';
import { toast } from '@/features/feedback/feedback';
import { ICONS } from '@/features/quick-actions/icons';
import { BodyMap } from '@/features/training/components/BodyMap';
import { useExerciseMuscleMap } from '@/features/training/hooks/useExerciseMuscleMap';
import { muscleLabel, type MuscleKey } from '@/features/training/muscles';
import { groupSets } from '@/features/workout/evaluate';
import { durationMinutes } from '@/features/workout/format';
import { useWorkout } from '@/features/workout/hooks/useWorkout';
import { cancelSession, finishSession } from '@/features/workout/sessionRepository';
import { useLeaveModal } from '@/hooks/useLeaveModal';
import { formatDay } from '@/utils/date';

const ABORT_REASONS = ['Schmerz', 'Erschöpft', 'Keine Zeit', 'Gerät belegt', 'Sonstiges'] as const;

/** Infos zum laufenden Training: Start, Dauer, Muskeln, Fortschritt je Übung und das Abbrechen mit Grund. */
export default function WorkoutInfoScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const leave = useLeaveModal();
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();
  const workout = useWorkout(Number(sessionId));
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState<string | null>(null);
  const [detailText, setDetailText] = useState('');
  // Tastaturhöhe: das mittig stehende Popup rückt damit nach oben, sodass das Eingabefeld sichtbar bleibt.
  const [keyboard, setKeyboard] = useState(0);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', (e) => setKeyboard(e.endCoordinates.height));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboard(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  const detail = workout.detail;
  const groups = detail ? groupSets(detail.sets) : [];
  const muscleMap = useExerciseMuscleMap(groups.map((g) => g.exerciseId));
  if (!detail) return null;

  const { session, sets } = detail;
  const planned = sets.filter((s) => !s.skipped);
  const done = planned.filter((s) => s.done).length;
  const started = new Date(session.startedAt);
  const time = `${String(started.getHours()).padStart(2, '0')}:${String(started.getMinutes()).padStart(2, '0')}`;
  const minutes = durationMinutes(session.startedAt, new Date().toISOString());

  // Muskeln aller Übungen, die nicht komplett übersprungen sind: Haupt- und Hilfsmuskeln.
  const primary = new Set<MuscleKey>();
  const secondary = new Set<MuscleKey>();
  for (const group of groups) {
    const entry = muscleMap[group.exerciseId];
    if (!entry || group.sets.every((s) => s.skipped)) continue;
    entry.primary.forEach((m) => primary.add(m));
    entry.secondary.forEach((m) => secondary.add(m));
  }
  const helpers = [...secondary].filter((m) => !primary.has(m));

  const reasonText = [reason, detailText.trim()].filter(Boolean).join(': ');

  /**
   * Abbrechen: Mit abgehakten Sätzen bleibt das Training gespeichert, der Grund steht in der Notiz.
   * Ohne abgehakten Satz gibt es nichts zu speichern, dann wird die Einheit verworfen.
   */
  const abort = async () => {
    if (!reasonText) return;
    setAsking(false);
    if (done === 0) {
      await cancelSession(db, session.id);
      toast.deleted('Training abgebrochen');
      leave('/training');
      return;
    }
    const type = await finishSession(db, detail, { feeling: session.feeling, note: `Abgebrochen: ${reasonText}` });
    toast.success(type ? 'Training abgebrochen, Schmerz im Symptom-Log' : 'Training abgebrochen');
    // Zurück zum Training: dort lädt die Seite neu und zeigt die Auswertung.
    router.back();
  };

  return (
    <KeyboardForm>
      <Card>
        <CardHeader icon={ICONS.info} sub={session.planId === null ? 'Freies Training' : 'Aus deinem Plan'} title={session.name} />
        <View style={styles.facts}>
          <Fact label="Gestartet" value={`${formatDay(session.startedAt)} ${time}`} />
          <Fact label="Dauer" value={minutes ? `${minutes} min` : '-'} />
          <Fact label="Sätze" value={`${done} von ${planned.length}`} />
        </View>
      </Card>

      {primary.size + helpers.length > 0 && (
        <Card>
          <CardHeader icon={ICONS.body} sub="Alle Übungen dieser Einheit" title="Muskeln im Training" />
          <View style={styles.muscles}>
            <BodyMap height={150} primary={[...primary]} secondary={helpers} />
            <View style={styles.pills}>
              {[...primary].map((m) => (
                <Text key={m} style={[styles.pill, styles.pillPrimary]}>
                  {muscleLabel(m)}
                </Text>
              ))}
              {helpers.map((m) => (
                <Text key={m} style={styles.pill}>
                  {muscleLabel(m)}
                </Text>
              ))}
            </View>
          </View>
        </Card>
      )}

      <Card>
        <CardHeader icon={ICONS.exercise} title="Übungen" />
        {groups.map((group) => {
          const own = group.sets.filter((s) => !s.skipped);
          const ownDone = own.filter((s) => s.done).length;
          return (
            <View key={group.sets[0].id} style={styles.row}>
              <Text numberOfLines={1} style={styles.name}>
                {group.name}
              </Text>
              <Text style={[styles.progress, own.length > 0 && ownDone === own.length && styles.progressDone]}>
                {own.length === 0 ? 'Übersprungen' : `${ownDone}/${own.length}`}
              </Text>
            </View>
          );
        })}
      </Card>

      <Button label="Training abbrechen" onPress={() => setAsking(true)} variant="danger" />

      <Modal animationType="fade" onRequestClose={() => setAsking(false)} statusBarTranslucent transparent visible={asking}>
        <View style={[styles.backdrop, { paddingBottom: spacing.lg + keyboard }]}>
          <Pressable accessibilityLabel="Schließen" onPress={() => setAsking(false)} style={StyleSheet.absoluteFill} />
          <View style={styles.popup}>
            <Text style={styles.popupTitle}>Training abbrechen</Text>
            <Text style={styles.popupText}>
              {done === 0
                ? 'Es ist noch kein Satz abgehakt, das Training wird nicht gespeichert.'
                : 'Das Training wird gespeichert, es zählen nur die abgehakten Sätze. Der Grund steht in der Notiz.'}
            </Text>
            <View style={styles.chips}>
              {ABORT_REASONS.map((r) => (
                <Chip key={r} label={r} onPress={() => setReason(reason === r ? null : r)} selected={reason === r} />
              ))}
            </View>
            <FormInput onChangeText={setDetailText} placeholder="Eigener Grund oder Ergänzung" value={detailText} />
            <View style={styles.popupActions}>
              <View style={styles.flex}>
                <Button label="Zurück" onPress={() => setAsking(false)} variant="secondary" />
              </View>
              <View style={styles.flex}>
                <Button disabled={!reasonText} label="Abbrechen" onPress={abort} variant="danger" />
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </KeyboardForm>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.fact}>
      <Text style={styles.factValue}>{value}</Text>
      <Text style={styles.factLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  facts: { flexDirection: 'row', gap: spacing.md },
  fact: { flex: 1, gap: 2 },
  factValue: { color: colors.text, fontSize: 16, fontWeight: '800' },
  factLabel: { color: colors.textMuted, fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.5 },
  muscles: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  pills: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs + 2 },
  pill: {
    color: colors.textMuted,
    backgroundColor: colors.surfaceRaised,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
    fontSize: 12,
    overflow: 'hidden',
  },
  pillPrimary: { color: colors.accent, backgroundColor: colors.accentSoft, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md, minHeight: 32 },
  name: { flex: 1, color: colors.text, fontSize: 15 },
  progress: { color: colors.textMuted, fontSize: 14, fontWeight: '700', fontVariant: ['tabular-nums'] },
  progressDone: { color: colors.success },
  // Popup mittig, bei offener Tastatur mittig im freien Bereich darüber.
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: spacing.lg },
  popup: {
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  popupTitle: { color: colors.text, fontSize: 20, fontWeight: '800' },
  popupText: { color: colors.textMuted, fontSize: 14, lineHeight: 20 },
  popupActions: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
});
