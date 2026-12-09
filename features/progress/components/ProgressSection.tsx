import { SymbolView } from 'expo-symbols';
import { StyleSheet, Text, View } from 'react-native';

import { BarChart, type Bar } from '@/components/charts/BarChart';
import { Card, CardHeader } from '@/components/ui/Card';
import { HeroCard, StatFooter } from '@/components/ui/HeroCard';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { ProgressFill } from '@/components/ui/ProgressFill';
import { ampel, colors, radius, spacing } from '@/constants/theme';
import { ICONS } from '@/features/quick-actions/icons';
import { shortDate } from '@/features/stats/hooks/useStats';
import { GOAL_WEEKS, type ProgressData } from '../useProgress';

const fmt = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');
const WEEKDAY_ROWS = ['Mo', '', 'Mi', '', 'Fr', '', 'So'];

/** Kurze, ehrliche Rückmeldung zum Stand der Woche. */
function headline(data: ProgressData): string {
  const week = data.thisWeek;
  if (!week) return 'Hier erscheint dein Fortschritt, sobald du trainierst.';
  const left = week.goal - week.done;
  if (week.met) return week.done > week.goal ? 'Wochenziel übertroffen. Gönn dir auch Erholung.' : 'Wochenziel geschafft. Stark!';
  if (week.done === 0) return `Diese Woche stehen ${week.goal} Einheiten an. Starte mit der ersten.`;
  return left === 1 ? 'Noch eine Einheit bis zum Wochenziel.' : `Noch ${left} Einheiten bis zum Wochenziel.`;
}

/** Wochenziel als Hero wie der Kalorienring: Ring mit erledigten Einheiten, Rückmeldung daneben, Kennzahlen unten. */
function Hero({ data }: { data: ProgressData }) {
  const week = data.thisWeek;
  const done = week?.done ?? 0;
  const met = week?.met ?? false;
  const tone = met ? ampel.good : colors.accent;
  const volume = data.volumeChange;
  return (
    <HeroCard glow={tone}>
      <View style={styles.heroTop}>
        <ProgressRing color={tone} colorFrom={met ? '#BBF7D0' : '#E6FF8F'} ratio={data.goal > 0 ? done / data.goal : 0} size={128} stroke={13}>
          <SymbolView name={met ? ICONS.check : ICONS.exercise} size={18} tintColor={colors.accent} />
          <Text style={styles.ringValue}>
            {done}
            <Text style={styles.ringGoal}>/{data.goal}</Text>
          </Text>
          <Text style={styles.caption}>Einheiten</Text>
        </ProgressRing>
        <View style={styles.heroText}>
          <Text style={styles.overline}>Deine Woche</Text>
          <Text style={styles.text}>{headline(data)}</Text>
        </View>
      </View>
      <StatFooter
        stats={[
          { label: 'Serie', value: `${data.streak} Wo.` },
          {
            label: 'Volumen',
            value: volume === null ? '-' : `${volume > 0 ? '+' : ''}${volume} %`,
            color: volume === null ? undefined : volume >= 0 ? ampel.good : ampel.bad,
          },
          { label: 'Rekorde', value: String(data.records.length), color: data.records.length > 0 ? colors.accent : undefined },
        ]}
      />
    </HeroCard>
  );
}

function GoalHistory({ data }: { data: ProgressData }) {
  const max = Math.max(data.goal, ...data.goalWeeks.map((w) => w.done));
  const bars: Bar[] = data.goalWeeks.map((w, i) => ({
    key: w.week,
    label: shortDate(w.week).slice(0, 5),
    value: w.done,
    display: `${w.done}/${w.goal}`,
    color: w.met ? ampel.good : colors.accent,
    marker: i === data.goalWeeks.length - 1,
  }));
  return (
    <Card>
      <CardHeader icon={ICONS.trend} title={`Wochenziel, letzte ${GOAL_WEEKS} Wochen`} />
      <BarChart bars={bars} max={max} />
      <Text style={styles.caption}>
        Grün: Ziel erreicht. Gemessen am aktuellen Wochenplan. Der Punkt markiert die laufende Woche.
      </Text>
    </Card>
  );
}

function Calendar({ data }: { data: ProgressData }) {
  if (data.heat.length === 0) return null;
  return (
    <Card>
      <CardHeader icon={ICONS.calendar} title="Trainingskalender" />
      <View style={styles.heat}>
        <View style={styles.heatLabels}>
          {WEEKDAY_ROWS.map((label, i) => (
            <Text key={i} style={styles.heatLabel}>{label}</Text>
          ))}
        </View>
        <View style={styles.heatGrid}>
          {data.heat.map((week) => (
            <View key={week[0].key} style={styles.heatColumn}>
              {week.map((cell) => (
                <View
                  key={cell.key}
                  style={[
                    styles.cell,
                    cell.future && styles.cellFuture,
                    cell.count === 1 && styles.cellOne,
                    cell.count > 1 && styles.cellMany,
                  ]}
                />
              ))}
            </View>
          ))}
        </View>
      </View>
      <Text style={styles.caption}>{data.totalSessions} Einheiten in den letzten 12 Wochen. Jedes Feld ist ein Tag.</Text>
    </Card>
  );
}

/** Balken für einen Muskel mit Satzanzahl. */
export function MuscleBar({ label, sets, ratio }: { label: string; sets: number; ratio: number }) {
  return (
    <View style={styles.muscleRow}>
      <View style={styles.muscleHead}>
        <Text style={styles.muscleName}>{label}</Text>
        <Text style={styles.caption}>{sets} {sets === 1 ? 'Satz' : 'Sätze'}</Text>
      </View>
      <View style={styles.trackSmall}>
        <ProgressFill ratio={Math.max(0.08, ratio)} style={styles.fill} />
      </View>
    </View>
  );
}

function Records({ data }: { data: ProgressData }) {
  return (
    <Card>
      <CardHeader icon={ICONS.trophy} title="Neue Bestwerte" />
      {data.records.length === 0 ? (
        <Text style={styles.caption}>
          Noch kein neuer Rekord in den letzten 60 Tagen. Sobald du bei einer Übung schwerer wirst als je zuvor, steht es hier.
        </Text>
      ) : (
        data.records.map((r) => (
          <View key={`${r.exerciseId}-${r.day}`} style={styles.record}>
            <View style={styles.recordText}>
              <Text style={styles.muscleName}>{r.name}</Text>
              <Text style={styles.caption}>{shortDate(r.day)}  ·  vorher {fmt(r.previous)} kg</Text>
            </View>
            <Text style={styles.recordValue}>{fmt(r.weight)} kg</Text>
            <Text style={styles.recordDelta}>+{fmt(r.weight - r.previous)}</Text>
          </View>
        ))
      )}
    </Card>
  );
}

/** Stand der laufenden Woche für den Heute-Screen. */
export function WeekProgressCard({ data }: { data: ProgressData }) {
  return data.loaded ? <Hero data={data} /> : null;
}

/** Langzeit-Grafiken im Account-Tab. Alles wird aus den gespeicherten Einheiten berechnet. */
export function ProgressSection({ data }: { data: ProgressData }) {
  if (!data.loaded) return null;
  return (
    <>
      <GoalHistory data={data} />
      <Records data={data} />
      <Calendar data={data} />
    </>
  );
}

const CELL = 18;

const styles = StyleSheet.create({
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  heroText: { flex: 1, gap: spacing.xs },
  overline: { color: colors.textMuted, fontSize: 11, fontWeight: '600', letterSpacing: 0.5, textTransform: 'uppercase' },
  ringValue: { color: colors.text, fontSize: 30, fontWeight: '800', fontVariant: ['tabular-nums'], lineHeight: 34, marginTop: 2 },
  ringGoal: { color: colors.textMuted, fontSize: 16, fontWeight: '600' },
  trackSmall: { height: 6, borderRadius: 3, backgroundColor: colors.surfaceRaised, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 6, backgroundColor: colors.accent },
  text: { color: colors.text, fontSize: 15, lineHeight: 22 },
  caption: { color: colors.textMuted, fontSize: 12, lineHeight: 17 },
  heat: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  heatLabels: { gap: 3 },
  heatLabel: { color: colors.textMuted, fontSize: 10, height: CELL, lineHeight: CELL },
  heatGrid: { flex: 1, flexDirection: 'row', justifyContent: 'space-between' },
  heatColumn: { gap: 3 },
  cell: { width: CELL, height: CELL, borderRadius: 4, backgroundColor: colors.surfaceRaised },
  cellFuture: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.border },
  cellOne: { backgroundColor: colors.accent, opacity: 0.55 },
  cellMany: { backgroundColor: colors.accent },
  muscleRow: { gap: 4 },
  muscleHead: { flexDirection: 'row', justifyContent: 'space-between' },
  muscleName: { color: colors.text, fontSize: 15, fontWeight: '600' },
  record: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  recordText: { flex: 1, gap: 2 },
  recordValue: { color: colors.text, fontSize: 17, fontWeight: '700' },
  recordDelta: {
    color: colors.onAccent,
    backgroundColor: colors.accent,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    fontSize: 13,
    fontWeight: '700',
    overflow: 'hidden',
  },
});
