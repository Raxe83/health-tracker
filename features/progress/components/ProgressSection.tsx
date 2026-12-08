import { StyleSheet, Text, View } from 'react-native';

import { BarChart, type Bar } from '@/components/charts/BarChart';
import { Card, SectionTitle } from '@/components/ui/Card';
import { ampel, colors, radius, spacing } from '@/constants/theme';
import { BodyMap } from '@/features/training/components/BodyMap';
import { muscleLabel, type MuscleKey } from '@/features/training/muscles';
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

function Hero({ data }: { data: ProgressData }) {
  const week = data.thisWeek;
  const ratio = week && week.goal > 0 ? Math.min(1, week.done / week.goal) : 0;
  return (
    <Card>
      <SectionTitle>Deine Woche</SectionTitle>
      <Text style={styles.big}>
        {week?.done ?? 0}
        <Text style={styles.bigSub}> / {data.goal} Einheiten</Text>
      </Text>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${ratio * 100}%` }]} />
      </View>
      <Text style={styles.text}>{headline(data)}</Text>
      <View style={styles.facts}>
        <Fact label="Serie" value={`${data.streak} ${data.streak === 1 ? 'Woche' : 'Wochen'}`} />
        <Fact
          label="Volumen"
          tone={data.volumeChange === null ? undefined : data.volumeChange >= 0 ? 'good' : 'bad'}
          value={data.volumeChange === null ? '-' : `${data.volumeChange > 0 ? '+' : ''}${data.volumeChange} %`}
        />
        <Fact label="Rekorde" value={String(data.records.length)} />
      </View>
      <Text style={styles.caption}>Serie: Wochen in Folge mit erreichtem Wochenziel. Volumen im Vergleich zur Vorwoche.</Text>
    </Card>
  );
}

function Fact({ label, value, tone }: { label: string; value: string; tone?: 'good' | 'bad' }) {
  return (
    <View style={styles.fact}>
      <Text style={[styles.factValue, tone === 'good' && { color: ampel.good }, tone === 'bad' && { color: ampel.bad }]}>
        {value}
      </Text>
      <Text style={styles.caption}>{label}</Text>
    </View>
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
      <SectionTitle>{`Wochenziel, letzte ${GOAL_WEEKS} Wochen`}</SectionTitle>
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
      <SectionTitle>Trainingskalender</SectionTitle>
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

function Muscles({ data }: { data: ProgressData }) {
  const primary = [...data.primary.entries()].sort((a, b) => b[1] - a[1]);
  const primaryKeys = primary.map(([key]) => key);
  const secondaryKeys = [...data.secondary.keys()].filter((key) => !data.primary.has(key));
  const maxSets = Math.max(1, ...primary.map(([, n]) => n));
  return (
    <Card>
      <SectionTitle>Trainierte Muskeln, letzte 7 Tage</SectionTitle>
      {primary.length === 0 ? (
        <Text style={styles.caption}>
          {data.uncounted > 0
            ? 'Hier zählen nur abgehakte Sätze, und in deinen letzten Einheiten ist keiner abgehakt.'
            : 'Noch nichts trainiert. Abgehakte Sätze lassen hier die belasteten Muskeln leuchten.'}
        </Text>
      ) : (
        <View style={styles.muscles}>
          <View style={styles.muscleList}>
            {primary.slice(0, 6).map(([key, sets]) => (
              <MuscleBar key={key} label={muscleLabel(key)} ratio={sets / maxSets} sets={sets} />
            ))}
          </View>
          <BodyMap height={150} primary={primaryKeys as MuscleKey[]} secondary={secondaryKeys} />
        </View>
      )}
      {data.uncounted > 0 && (
        <Text style={styles.caption}>
          {data.uncounted === 1 ? '1 Einheit fehlt' : `${data.uncounted} Einheiten fehlen`}. Öffne sie unter Training bei
          Letzte Trainings und zähle die Sätze nach.
        </Text>
      )}
    </Card>
  );
}

function MuscleBar({ label, sets, ratio }: { label: string; sets: number; ratio: number }) {
  return (
    <View style={styles.muscleRow}>
      <View style={styles.muscleHead}>
        <Text style={styles.muscleName}>{label}</Text>
        <Text style={styles.caption}>{sets} {sets === 1 ? 'Satz' : 'Sätze'}</Text>
      </View>
      <View style={styles.trackSmall}>
        <View style={[styles.fill, { width: `${Math.max(8, ratio * 100)}%` }]} />
      </View>
    </View>
  );
}

function Records({ data }: { data: ProgressData }) {
  return (
    <Card>
      <SectionTitle>Neue Bestwerte</SectionTitle>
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

/** Belastete Muskeln der letzten 7 Tage für den Heute-Screen. */
export function MusclesCard({ data }: { data: ProgressData }) {
  return data.loaded ? <Muscles data={data} /> : null;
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
  big: { color: colors.text, fontSize: 40, fontWeight: '700' },
  bigSub: { color: colors.textMuted, fontSize: 16, fontWeight: '500' },
  track: { height: 12, borderRadius: 6, backgroundColor: colors.surfaceRaised, overflow: 'hidden' },
  trackSmall: { height: 6, borderRadius: 3, backgroundColor: colors.surfaceRaised, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 6, backgroundColor: colors.accent },
  text: { color: colors.text, fontSize: 15, lineHeight: 22 },
  caption: { color: colors.textMuted, fontSize: 12, lineHeight: 17 },
  facts: { flexDirection: 'row', justifyContent: 'space-around' },
  fact: { alignItems: 'center', gap: 2 },
  factValue: { color: colors.text, fontSize: 20, fontWeight: '700' },
  heat: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  heatLabels: { gap: 3 },
  heatLabel: { color: colors.textMuted, fontSize: 10, height: CELL, lineHeight: CELL },
  heatGrid: { flex: 1, flexDirection: 'row', justifyContent: 'space-between' },
  heatColumn: { gap: 3 },
  cell: { width: CELL, height: CELL, borderRadius: 4, backgroundColor: colors.surfaceRaised },
  cellFuture: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.border },
  cellOne: { backgroundColor: colors.accent, opacity: 0.55 },
  cellMany: { backgroundColor: colors.accent },
  muscles: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  muscleList: { flex: 1, gap: spacing.md },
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
