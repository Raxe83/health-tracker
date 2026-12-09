import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Button } from '@/components/ui/Button';
import { Card, SectionTitle } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { FormInput } from '@/components/ui/FormInput';
import { KeyboardForm } from '@/components/ui/KeyboardForm';
import { NumberField } from '@/components/ui/NumberField';
import { ampel, colors, spacing } from '@/constants/theme';
import { EXPERIENCE, GOALS, PLACES } from '@/features/planner/aiPlanner';
import { AiThinking } from '@/features/ai/AiThinking';
import { usePlanner } from '@/features/planner/usePlanner';
import { useLeaveModal } from '@/hooks/useLeaveModal';

const FEW_EXERCISES = 60;
const PER_HAND = ['Kurzhantel', 'Kettlebell'];

export default function PlanAiScreen() {
  const router = useRouter();
  const leave = useLeaveModal();
  const planner = usePlanner();
  const { proposal } = planner;

  return (
    <View style={styles.screen}>
      <KeyboardForm
        key={planner.generation}
        footer={
          proposal ? (
            <Button
              disabled={planner.busy || planner.selectedCount === 0}
              label={`Als Training speichern (${planner.selectedCount} Übungen)`}
              onPress={planner.save}
            />
          ) : (
            <Button disabled={planner.busy} label="Übungen vorschlagen" onPress={planner.generate} />
          )
        }>
        {proposal && (
          <>
            <Animated.View entering={FadeInDown.duration(350)}>
              <Card>
                <SectionTitle>Vorschlag</SectionTitle>
                <FormInput onChangeText={planner.setName} placeholder="Name des Trainings" value={planner.name} />
                {proposal.reason ? <Text style={styles.text}>{proposal.reason}</Text> : null}
                <Text style={styles.hint}>Hak ab, was dir nicht zusagt. Gespeichert wird nur, was angehakt ist. Die Gewichte sind grobe Startwerte: Taste dich heran und pass sie an.</Text>
                <Button disabled={planner.busy} label="Neu vorschlagen" onPress={planner.generate} variant="secondary" />
              </Card>
            </Animated.View>
            {proposal.days.map((day, dayIndex) => (
              <Animated.View entering={FadeInDown.delay((dayIndex + 1) * 160).duration(350)} key={`${dayIndex}-${day.name}`}>
                <Card>
                  <SectionTitle>{day.name}</SectionTitle>
                  {day.items.map((item) => {
                    const on = planner.isSelected(dayIndex, item.exercise.id);
                    return (
                      <View key={item.exercise.id} style={styles.entry}>
                        <View style={styles.item}>
                          <Pressable
                            accessibilityLabel={item.exercise.name}
                            accessibilityRole="checkbox"
                            accessibilityState={{ checked: on }}
                            onPress={() => planner.toggle(dayIndex, item.exercise.id)}
                            style={styles.check}>
                            <View style={[styles.box, on && styles.boxOn]}>{on && <Text style={styles.tick}>✓</Text>}</View>
                            <View style={styles.flex}>
                              <Text style={[styles.name, !on && styles.off]}>{item.exercise.name}</Text>
                              <Text style={styles.hint}>
                                {item.sets} x {item.reps}{item.exercise.mode === 'time' ? ' s' : ' Wdh.'} · Pause {item.restSec} s
                              </Text>
                              {item.why ? <Text style={styles.hint}>{item.why}</Text> : null}
                            </View>
                          </Pressable>
                          <Pressable
                            accessibilityLabel={`${item.exercise.name}: Details`}
                            onPress={() => router.push({ pathname: '/exercise-detail', params: { id: String(item.exercise.id) } })}
                            style={styles.info}>
                            <Text style={styles.link}>Info</Text>
                          </Pressable>
                        </View>
                        {on && item.exercise.mode === 'weight_reps' && (
                          <View style={styles.weight}>
                            <NumberField
                              decimal
                              label={PER_HAND.includes(item.exercise.equipment) ? 'Gewicht je Hantel' : 'Gewicht'}
                              max={300}
                              onChange={(v) => planner.setWeight(dayIndex, item.exercise.id, v)}
                              step={PER_HAND.includes(item.exercise.equipment) ? 1 : 2.5}
                              unit="kg"
                              value={planner.weightOf(dayIndex, item.exercise.id, item.weight)}
                            />
                            <Text style={styles.hint}>{item.fromHistory ? 'Aus deinem letzten Training' : 'AI-Schätzung'}</Text>
                          </View>
                        )}
                      </View>
                    );
                  })}
                </Card>
              </Animated.View>
            ))}
          </>
        )}

        {planner.error && <Text style={styles.error}>{planner.error}</Text>}

        <Card>
          <SectionTitle>Dein Ziel</SectionTitle>
          <View style={styles.chips}>
            {GOALS.map((g) => (
              <Chip key={g.key} label={g.label} onPress={() => planner.setGoal(g.key)} selected={planner.goal === g.key} />
            ))}
          </View>
          {planner.goal === 'rehab' && (
            <Text style={styles.hint}>Nur eine Orientierung, kein Ersatz für Arzt oder Physio. Stimm Übungen und Belastung ab.</Text>
          )}
          <SectionTitle>Trainingserfahrung</SectionTitle>
          <View style={styles.chips}>
            {EXPERIENCE.map((x) => (
              <Chip key={x.key} label={x.label} onPress={() => planner.setExperience(x.key)} selected={planner.experience === x.key} />
            ))}
          </View>
          <SectionTitle>Wo trainierst du?</SectionTitle>
          <View style={styles.chips}>
            {PLACES.map((p) => (
              <Chip key={p.key} label={p.label} onPress={() => planner.setPlace(p.key)} selected={planner.place === p.key} />
            ))}
          </View>
          <NumberField label="Tage pro Woche" max={6} min={1} onChange={planner.setDays} value={planner.days} />
          <NumberField label="Dauer je Einheit" max={180} min={10} onChange={planner.setMinutes} step={5} unit="Min." value={planner.minutes} />
          <FormInput
            multiline
            onChangeText={planner.setWishes}
            placeholder="Wünsche oder Einschränkungen, z. B. rechtes Knie schmerzt bei tiefen Beugen"
            value={planner.wishes}
          />
          <Text style={styles.hint}>
            {planner.candidateCount} Übungen aus Katalog und eigenen Übungen stehen zur Wahl. An Google (Gemini) gehen deine Angaben, die Übungsliste sowie Geschlecht, Alter, Größe und Körpergewicht, soweit eingetragen, aber nicht dein Name.
          </Text>
          {planner.candidateCount < FEW_EXERCISES && (
            <Button label="Mehr Auswahl: Übungskatalog öffnen" onPress={() => leave('/exercises')} variant="secondary" />
          )}
        </Card>
      </KeyboardForm>
      {planner.generating && (
        <AiThinking
          steps={[
            'Analysiere dein Ziel',
            `Durchsuche ${planner.candidateCount} Übungen`,
            'Stelle deine Trainingstage zusammen',
            'Wähle Sätze, Wiederholungen und Pausen',
            'Prüfe deine Einschränkungen',
          ]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  hint: { color: colors.textMuted, fontSize: 13, lineHeight: 18 },
  text: { color: colors.text, fontSize: 15, lineHeight: 22 },
  error: { color: colors.danger, fontSize: 14 },
  entry: { gap: spacing.xs },
  weight: { gap: spacing.xs, paddingLeft: 38 },
  item: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  check: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 56 },
  flex: { flex: 1, gap: 2 },
  box: {
    width: 26, height: 26, borderRadius: 7, borderWidth: 2, borderColor: colors.border,
    alignItems: 'center', justifyContent: 'center',
  },
  boxOn: { backgroundColor: ampel.good, borderColor: ampel.good },
  tick: { color: colors.bg, fontSize: 16, fontWeight: '800' },
  name: { color: colors.text, fontSize: 16, fontWeight: '600' },
  off: { color: colors.textMuted, textDecorationLine: 'line-through' },
  info: { minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.sm },
  link: { color: colors.accent, fontSize: 14, fontWeight: '600' },
});
