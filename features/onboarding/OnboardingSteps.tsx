import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { Chip } from '@/components/ui/Chip';
import { FormInput } from '@/components/ui/FormInput';
import { SelectCard } from '@/components/ui/SelectCard';
import { colors, radius, spacing, typography } from '@/constants/theme';
import { ACTIVITY_LEVELS, MACRO_COLORS } from '@/features/nutrition/constants';
import { GOALS, PLACES } from '@/features/planner/aiPlanner';
import { timeLabel } from '@/features/reminders/logic';
import { WEEKDAY_LONG, WEEKDAY_SHORT } from '@/features/schedule/logic';
import { REMINDER_SUGGESTIONS, SYMPTOM_SUGGESTIONS } from './options';
import type { useOnboardingForm } from './useOnboardingForm';

type Form = ReturnType<typeof useOnboardingForm>;

const icon = (android: string, ios: string) => ({ android, ios, web: android }) as SymbolViewProps['name'];

/** Gestaffeltes Einblenden der Elemente eines Schritts. */
const enter = (index: number) => FadeInDown.delay(80 + index * 60).duration(380);

function Heading({ title, text }: { title: string; text: string }) {
  return (
    <Animated.View entering={enter(0)} style={styles.heading}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.lead}>{text}</Text>
    </Animated.View>
  );
}

function Label({ children }: { children: string }) {
  return <Text style={styles.label}>{children}</Text>;
}

// ---------------------------------------------------------------- Willkommen

const FEATURES = [
  { icon: icon('fitness_center', 'dumbbell.fill'), title: 'Training', text: 'Pläne, Wochenplan und Fortschritt' },
  { icon: icon('restaurant', 'fork.knife'), title: 'Ernährung', text: 'Kalorien, Makros, Barcode und Foto' },
  { icon: icon('monitor_heart', 'heart.text.square'), title: 'Wohlbefinden', text: 'Beschwerden und Verlauf im Blick' },
  { icon: icon('notifications', 'bell.fill'), title: 'Erinnerungen', text: 'Damit nichts untergeht' },
];

export function WelcomeStep() {
  return (
    <View style={styles.step}>
      <Animated.View entering={FadeIn.duration(600)} style={styles.logo}>
        <View style={styles.logoRing}>
          <SymbolView name={icon('bolt', 'bolt.fill')} size={44} tintColor={colors.onAccent} />
        </View>
      </Animated.View>
      <Heading
        text="Training, Ernährung und Wohlbefinden an einem Ort. In zwei Minuten richten wir alles passend für dich ein."
        title="Willkommen"
      />
      <View style={styles.features}>
        {FEATURES.map((f, i) => (
          <Animated.View entering={enter(i + 1)} key={f.title} style={styles.feature}>
            <View style={styles.featureIcon}>
              <SymbolView name={f.icon} size={22} tintColor={colors.accent} />
            </View>
            <View style={styles.flex}>
              <Text style={styles.featureTitle}>{f.title}</Text>
              <Text style={styles.caption}>{f.text}</Text>
            </View>
          </Animated.View>
        ))}
      </View>
      <Animated.View entering={enter(6)} style={styles.privacy}>
        <SymbolView name={icon('lock', 'lock.fill')} size={16} tintColor={colors.textMuted} />
        <Text style={styles.caption}>Alle Daten bleiben auf deinem Handy.</Text>
      </Animated.View>
    </View>
  );
}

// ---------------------------------------------------------------- Über dich

function NumberInput({ label, unit, value, onChange }: { label: string; unit: string; value: number | null; onChange: (n: number | null) => void }) {
  return (
    <View style={styles.numberField}>
      <Label>{label}</Label>
      <View style={styles.numberRow}>
        <TextInput
          defaultValue={value ? String(value) : ''}
          keyboardType="decimal-pad"
          onChangeText={(t) => {
            const n = Number(t.replace(',', '.'));
            onChange(t.trim() && Number.isFinite(n) ? n : null);
          }}
          placeholder="-"
          placeholderTextColor={colors.textMuted}
          style={styles.numberInput}
        />
        <Text style={styles.unit}>{unit}</Text>
      </View>
    </View>
  );
}

export function AboutStep({ form }: { form: Form }) {
  const { draft, patch } = form;
  return (
    <View style={styles.step}>
      <Heading text="Damit Kalorienbedarf, Körperansicht und Trainingsvorschläge zu dir passen." title="Über dich" />
      <Animated.View entering={enter(1)} style={styles.group}>
        <Label>Wie dürfen wir dich nennen?</Label>
        <FormInput onChangeText={(name) => patch({ name })} placeholder="Vorname (optional)" value={draft.name} />
      </Animated.View>
      <Animated.View entering={enter(2)} style={styles.group}>
        <Label>Geschlecht</Label>
        <View style={styles.row}>
          <SelectCard compact icon={icon('female', 'figure.stand.dress')} onPress={() => patch({ gender: 'female' })} selected={draft.gender === 'female'} title="Weiblich" />
          <SelectCard compact icon={icon('male', 'figure.stand')} onPress={() => patch({ gender: 'male' })} selected={draft.gender === 'male'} title="Männlich" />
        </View>
      </Animated.View>
      <Animated.View entering={enter(3)} style={styles.row}>
        <NumberInput label="Geburtsjahr" onChange={(birthYear) => patch({ birthYear })} unit="" value={draft.birthYear} />
        <NumberInput label="Größe" onChange={(heightCm) => patch({ heightCm })} unit="cm" value={draft.heightCm} />
        <NumberInput label="Gewicht" onChange={(weightKg) => patch({ weightKg })} unit="kg" value={draft.weightKg} />
      </Animated.View>
    </View>
  );
}

// ---------------------------------------------------------------- Ziel

const NUTRITION_GOALS = [
  { key: 'cut', title: 'Abnehmen', sub: 'Leichtes Kaloriendefizit', icon: icon('trending_down', 'arrow.down.right') },
  { key: 'maintain', title: 'Gewicht halten', sub: 'Fit bleiben, Form verbessern', icon: icon('trending_flat', 'arrow.right') },
  { key: 'bulk', title: 'Aufbauen', sub: 'Muskeln mit leichtem Überschuss', icon: icon('trending_up', 'arrow.up.right') },
] as const;

const ACTIVITY_ICONS = [
  icon('chair', 'sofa.fill'),
  icon('directions_walk', 'figure.walk'),
  icon('directions_run', 'figure.run'),
  icon('bolt', 'bolt.fill'),
];

export function GoalStep({ form }: { form: Form }) {
  const { draft, patch, goal } = form;
  return (
    <View style={styles.step}>
      <Heading text="Daraus berechnen wir dein Tagesziel. Du kannst es später jederzeit anpassen." title="Dein Ziel" />
      <Animated.View entering={enter(1)} style={styles.group}>
        {NUTRITION_GOALS.map((g) => (
          <SelectCard
            icon={g.icon}
            key={g.key}
            onPress={() => patch({ nutritionGoal: g.key })}
            selected={draft.nutritionGoal === g.key}
            sub={g.sub}
            title={g.title}
          />
        ))}
      </Animated.View>
      <Animated.View entering={enter(2)} style={styles.group}>
        <Label>Wie aktiv bist du im Alltag?</Label>
        {ACTIVITY_LEVELS.map((a, i) => (
          <SelectCard icon={ACTIVITY_ICONS[i]} key={a.factor} onPress={() => patch({ activity: a.factor })} selected={draft.activity === a.factor} title={a.label} />
        ))}
      </Animated.View>
      {goal && (
        <Animated.View entering={enter(3)} style={styles.result}>
          <Text style={styles.label}>Dein Tagesziel</Text>
          <Animated.View entering={FadeIn.duration(250)} key={`${goal.kcal}-${goal.protein}`} style={styles.resultRow}>
            <View style={styles.resultItem}>
              <Text style={[styles.resultValue, { color: colors.accent }]}>{goal.kcal}</Text>
              <Text style={styles.caption}>kcal</Text>
            </View>
            <View style={styles.resultItem}>
              <Text style={[styles.resultValue, { color: MACRO_COLORS.protein }]}>{goal.protein} g</Text>
              <Text style={styles.caption}>Protein</Text>
            </View>
            <View style={styles.resultItem}>
              <Text style={[styles.resultValue, { color: MACRO_COLORS.carbs }]}>{goal.carbs} g</Text>
              <Text style={styles.caption}>Kohlenhydrate</Text>
            </View>
          </Animated.View>
          <Text style={styles.caption}>Richtwert nach Mifflin-St Jeor, keine medizinische Empfehlung.</Text>
        </Animated.View>
      )}
    </View>
  );
}

// ---------------------------------------------------------------- Training

const PLACE_ICONS = [icon('fitness_center', 'dumbbell.fill'), icon('home', 'house.fill'), icon('self_improvement', 'figure.mind.and.body')];

export function TrainingStep({ form }: { form: Form }) {
  const { draft, patch, toggleIn } = form;
  return (
    <View style={styles.step}>
      <Heading text="Daraus entstehen dein Wochenplan und die Vorschläge des AI-Trainingsplaners." title="Training" />
      <Animated.View entering={enter(1)} style={styles.group}>
        <Label>Was ist dein Ziel?</Label>
        <View style={styles.chips}>
          {GOALS.map((g) => (
            <Chip key={g.key} label={g.label} onPress={() => patch({ trainingGoal: g.key })} selected={draft.trainingGoal === g.key} />
          ))}
        </View>
      </Animated.View>
      <Animated.View entering={enter(2)} style={styles.group}>
        <Label>Wo trainierst du?</Label>
        {PLACES.map((p, i) => (
          <SelectCard icon={PLACE_ICONS[i]} key={p.key} onPress={() => patch({ place: p.key })} selected={draft.place === p.key} title={p.label} />
        ))}
      </Animated.View>
      <Animated.View entering={enter(3)} style={styles.group}>
        <Label>An welchen Tagen willst du trainieren?</Label>
        <View style={styles.days}>
          {WEEKDAY_SHORT.map((day, weekday) => {
            const on = draft.trainingDays.includes(weekday);
            return (
              <Pressable
                accessibilityLabel={WEEKDAY_LONG[weekday]}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                key={day}
                onPress={() => toggleIn('trainingDays', weekday)}
                style={[styles.day, on && styles.dayOn]}>
                <Text style={[styles.dayText, on && styles.dayTextOn]}>{day}</Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={styles.caption}>
          {draft.trainingDays.length === 0
            ? 'Noch keine Tage gewählt. Du kannst die Woche auch später planen.'
            : `${draft.trainingDays.length} ${draft.trainingDays.length === 1 ? 'Einheit' : 'Einheiten'} pro Woche, die übrigen Tage sind Ruhetage.`}
        </Text>
      </Animated.View>
    </View>
  );
}

// ---------------------------------------------------------------- Gesundheit

export function HealthStep({ form }: { form: Form }) {
  const { draft, toggleIn } = form;
  const [custom, setCustom] = useState('');
  const options = [...SYMPTOM_SUGGESTIONS, ...draft.symptoms.filter((s) => !(SYMPTOM_SUGGESTIONS as readonly string[]).includes(s))];

  const addCustom = () => {
    const name = custom.trim();
    if (name && !draft.symptoms.includes(name)) toggleIn('symptoms', name);
    setCustom('');
  };

  return (
    <View style={styles.step}>
      <Heading
        text="Was möchtest du beobachten? Daraus entstehen deine Symptome, die du mit einem Tipp einträgst. Du kannst auch nichts wählen."
        title="Gesundheit"
      />
      <Animated.View entering={enter(1)} style={styles.chips}>
        {options.map((s) => (
          <Chip key={s} label={s} onPress={() => toggleIn('symptoms', s)} selected={draft.symptoms.includes(s)} />
        ))}
      </Animated.View>
      <Animated.View entering={enter(2)} style={styles.addRow}>
        <View style={styles.flex}>
          <FormInput onChangeText={setCustom} onSubmitEditing={addCustom} placeholder="Eigenes hinzufügen" returnKeyType="done" value={custom} />
        </View>
        <Pressable accessibilityLabel="Hinzufügen" accessibilityRole="button" onPress={addCustom} style={styles.addButton}>
          <SymbolView name={icon('add', 'plus')} size={24} tintColor={colors.onAccent} />
        </Pressable>
      </Animated.View>
    </View>
  );
}

// ---------------------------------------------------------------- Erinnerungen

export function RemindersStep({ form }: { form: Form }) {
  const { draft, toggleIn } = form;
  const list = REMINDER_SUGGESTIONS.filter((r) => (r.key === 'training' ? draft.trainingDays.length > 0 : true)).filter((r) =>
    r.key === 'symptoms' ? draft.symptoms.length > 0 : true,
  );
  return (
    <View style={styles.step}>
      <Heading text="Kleine Stupser zur richtigen Zeit. Uhrzeiten und eigene Erinnerungen stellst du später im Account ein." title="Erinnerungen" />
      <View style={styles.group}>
        {list.map((r, i) => {
          const on = draft.reminders.includes(r.key);
          return (
            <Animated.View entering={enter(i + 1)} key={r.key}>
              <Pressable
                accessibilityRole="switch"
                accessibilityState={{ checked: on }}
                onPress={() => toggleIn('reminders', r.key)}
                style={[styles.reminder, on && styles.reminderOn]}>
                <View style={styles.flex}>
                  <Text style={styles.featureTitle}>{r.title}</Text>
                  <Text style={styles.caption}>
                    {r.label} um {timeLabel(r.hour, r.minute)}
                  </Text>
                </View>
                <Switch
                  onValueChange={() => toggleIn('reminders', r.key)}
                  thumbColor={on ? colors.onAccent : colors.textMuted}
                  trackColor={{ false: colors.surfaceRaised, true: colors.accent }}
                  value={on}
                />
              </Pressable>
            </Animated.View>
          );
        })}
      </View>
      {draft.reminders.length > 0 && (
        <Animated.Text entering={FadeIn} style={styles.caption}>
          Zum Abschluss fragt Android, ob die App Benachrichtigungen senden darf.
        </Animated.Text>
      )}
    </View>
  );
}

// ---------------------------------------------------------------- Fertig

export function DoneStep({ form }: { form: Form }) {
  const { draft, goal } = form;
  const days = [...draft.trainingDays].sort((a, b) => a - b).map((d) => WEEKDAY_SHORT[d]);
  const lines = [
    { icon: icon('restaurant', 'fork.knife'), text: goal ? `${goal.kcal} kcal und ${goal.protein} g Protein pro Tag` : 'Tagesziel offen' },
    { icon: icon('calendar_month', 'calendar'), text: days.length > 0 ? `Training am ${days.join(', ')}` : 'Wochenplan legst du später fest' },
    { icon: icon('monitor_heart', 'heart.text.square'), text: draft.symptoms.length > 0 ? `${draft.symptoms.length} Symptome zum Beobachten` : 'Keine Symptome, jederzeit ergänzbar' },
    { icon: icon('notifications', 'bell.fill'), text: draft.reminders.length > 0 ? `${draft.reminders.length} Erinnerungen` : 'Keine Erinnerungen' },
  ];
  return (
    <View style={styles.step}>
      <Animated.View entering={FadeIn.duration(500)} style={styles.logo}>
        <View style={styles.logoRing}>
          <SymbolView name={icon('check', 'checkmark')} size={48} tintColor={colors.onAccent} />
        </View>
      </Animated.View>
      <Heading
        text="Das ist dein Setup. Als Nächstes kannst du auf der Startseite deinen ersten Trainingsplan erstellen."
        title={draft.name.trim() ? `Alles bereit, ${draft.name.trim()}` : 'Alles bereit'}
      />
      <View style={styles.group}>
        {lines.map((l, i) => (
          <Animated.View entering={enter(i + 1)} key={l.text} style={styles.feature}>
            <View style={styles.featureIcon}>
              <SymbolView name={l.icon} size={20} tintColor={colors.accent} />
            </View>
            <Text style={[styles.featureTitle, styles.flex]}>{l.text}</Text>
          </Animated.View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  step: { gap: spacing.xl },
  heading: { gap: spacing.sm },
  title: { ...typography.display, color: colors.text },
  lead: { ...typography.body, color: colors.textMuted },
  label: { ...typography.overline, color: colors.textMuted },
  caption: { ...typography.caption, color: colors.textMuted },
  group: { gap: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  flex: { flex: 1 },
  logo: { alignItems: 'center', paddingTop: spacing.xl },
  logoRing: {
    width: 96,
    height: 96,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 8,
    borderColor: colors.accentSoft,
  },
  features: { gap: spacing.md },
  feature: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  featureIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureTitle: { ...typography.bodyStrong, color: colors.text },
  privacy: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, justifyContent: 'center' },
  numberField: { flex: 1, gap: spacing.xs },
  numberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    minHeight: 52,
  },
  numberInput: { flex: 1, color: colors.text, fontSize: 18, fontWeight: '600', paddingVertical: spacing.sm },
  unit: { ...typography.caption, color: colors.textMuted },
  result: {
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  resultRow: { flexDirection: 'row', justifyContent: 'space-between' },
  resultItem: { alignItems: 'center', gap: 2, flex: 1 },
  resultValue: { fontSize: 22, fontWeight: '700' },
  days: { flexDirection: 'row', gap: spacing.xs },
  day: {
    flex: 1,
    aspectRatio: 1,
    maxHeight: 48,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  dayOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  dayText: { ...typography.bodyStrong, color: colors.text },
  dayTextOn: { color: colors.onAccent },
  addRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  addButton: {
    width: 52,
    height: 52,
    borderRadius: radius.md,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reminder: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  reminderOn: { borderColor: colors.accent, backgroundColor: colors.surfaceTint },
});
