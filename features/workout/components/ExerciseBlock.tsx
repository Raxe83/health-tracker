import { useRouter } from 'expo-router';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ampel, colors, radius, spacing } from '@/constants/theme';
import { ICONS } from '@/features/quick-actions/icons';
import { BodyMap } from '@/features/training/components/BodyMap';
import { useExerciseMuscles } from '@/features/training/hooks/useExerciseMuscles';
import { formatPrevious } from '../format';
import type { ExerciseGroup, PreviousPerformance, SetPatch, WorkoutSet } from '../types';
import { ExerciseNotes } from './ExerciseNotes';
import { SetRow, SetTableHeader } from './SetRow';

type Props = {
  group: ExerciseGroup;
  /** Erstes Bild der Übung, fehlt bei eigenen Übungen ohne Bild. */
  image: string | undefined;
  previous: PreviousPerformance | null | undefined;
  painThreshold: number;
  onPatch: (setId: number, patch: SetPatch) => void;
  onSetDone: (set: WorkoutSet) => void;
  onAddSet: (last: WorkoutSet) => void;
  onRemoveSet: (setId: number) => void;
  onSkip: () => void;
  onUnskip: () => void;
  onReplace: () => void;
};

/** Eine Übung im laufenden Training: Kopf mit Bild, Sätze und kompakte Aktionen. */
export function ExerciseBlock({
  group, image, previous, painThreshold, onPatch, onSetDone, onAddSet, onRemoveSet, onSkip, onUnskip, onReplace,
}: Props) {
  const router = useRouter();
  const muscles = useExerciseMuscles(group.exerciseId);
  const active = group.sets.filter((s) => !s.skipped);
  const skipped = group.sets.filter((s) => s.skipped);
  const last = active[active.length - 1];
  const nextOpen = active.find((s) => !s.done);
  const painful = active.some((s) => s.pain >= painThreshold);
  const hasDone = active.some((s) => s.done);
  const skipReason = skipped[0]?.skipReason;
  const skipPain = Math.max(0, ...skipped.map((s) => s.pain));

  return (
    <Card dense style={styles.card}>
      <Pressable
        accessibilityLabel={`${group.name}: Details`}
        accessibilityRole="button"
        onPress={() => router.push({ pathname: '/exercise-detail', params: { id: String(group.exerciseId) } })}
        style={styles.head}>
        <View style={styles.thumb}>
          {image ? (
            <Image resizeMode="cover" source={{ uri: image }} style={styles.image} />
          ) : (
            <BodyMap height={THUMB - 8} primary={muscles.primary} secondary={muscles.secondary} />
          )}
        </View>
        <View style={styles.headText}>
          <Text numberOfLines={2} style={styles.name}>
            {group.name}
          </Text>
          {previous ? (
            <Text numberOfLines={1} style={styles.previous}>
              {formatPrevious(group.mode, previous)}
            </Text>
          ) : null}
        </View>
        <SymbolView name={ICONS.chevron} size={18} tintColor={colors.textMuted} />
      </Pressable>
      {painful && (
        <Text style={styles.warning}>
          Schmerz ab {painThreshold}: Gewicht senken oder Übung überspringen. Bei anhaltendem Schmerz Physio fragen.
        </Text>
      )}

      <ExerciseNotes exerciseId={group.exerciseId} sessionId={group.sets[0].sessionId} />

      {skipped.length > 0 && (
        <View style={styles.skipped}>
          <Text style={styles.skippedTitle}>
            {active.length === 0 ? 'Übung übersprungen' : `${skipped.length} Sätze übersprungen`}
          </Text>
          <Text style={styles.skippedText}>
            {skipReason ?? 'Ohne Grund'}
            {skipPain > 0 ? `, Schmerz ${skipPain} von 10` : ''}
          </Text>
          <Button label="Rückgängig" onPress={onUnskip} size="sm" variant="secondary" />
        </View>
      )}

      {active.length > 0 && <SetTableHeader mode={group.mode} />}
      {active.map((set) => (
        <SetRow
          key={set.id}
          active={set.id === nextOpen?.id}
          set={set}
          onDone={() => onSetDone(set)}
          onPatch={(patch) => onPatch(set.id, patch)}
        />
      ))}

      {/* Freier Platz: Satz-Aktionen und Werkzeuge rutschen an den unteren Rand der Karte. */}
      <View style={styles.spacer} />

      {last && (
        <View style={styles.actions}>
          <Tool icon={ICONS.plus} label="Satz" onPress={() => onAddSet(last)} />
          {active.length > 1 && <Tool icon={ICONS.minus} label="Satz" onPress={() => onRemoveSet(last.id)} />}
        </View>
      )}

      <View style={styles.actions}>
        <Tool icon={ICONS.swap} label="Ersetzen" onPress={onReplace} />
        {active.length > 0 && <Tool icon={ICONS.skip} label={hasDone ? 'Rest auslassen' : 'Überspringen'} onPress={onSkip} />}
      </View>
    </Card>
  );
}

/** Kleiner Knopf mit Symbol und Beschriftung für Aktionen rund um die Übung. */
function Tool({ icon, label, onPress }: { icon: SymbolViewProps['name']; label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.tool, pressed && styles.toolPressed]}>
      <SymbolView name={icon} size={15} tintColor={colors.text} />
      <Text numberOfLines={1} style={styles.toolLabel}>
        {label}
      </Text>
    </Pressable>
  );
}

const THUMB = 92;

const styles = StyleSheet.create({
  card: { flex: 1 },
  spacer: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  thumb: {
    width: THUMB,
    height: THUMB,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  image: { width: '100%', height: '100%' },
  headText: { flex: 1, gap: 1 },
  name: { color: colors.text, fontSize: 16, fontWeight: '700' },
  previous: { color: colors.textMuted, fontSize: 12 },
  warning: { color: colors.danger, fontSize: 12, lineHeight: 16 },
  skipped: {
    gap: spacing.xs,
    padding: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: ampel.same,
    backgroundColor: colors.surfaceRaised,
  },
  skippedTitle: { color: ampel.same, fontSize: 13, fontWeight: '700' },
  skippedText: { color: colors.text, fontSize: 12 },
  actions: { flexDirection: 'row', gap: spacing.xs + 2 },
  tool: {
    flex: 1,
    height: 34,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: spacing.xs,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceRaised,
  },
  toolPressed: { opacity: 0.7 },
  toolLabel: { color: colors.text, fontSize: 12, fontWeight: '600' },
});
