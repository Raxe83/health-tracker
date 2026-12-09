import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { TabScreen } from '@/components/TabScreen';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, SectionTitle } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { HeroCard } from '@/components/ui/HeroCard';
import { IconBadge } from '@/components/ui/IconBadge';
import { ScreenTitle } from '@/components/ui/ScreenTitle';
import { ampel, colors, spacing, typography } from '@/constants/theme';
import { ICONS } from '@/features/quick-actions/icons';
import { PlanCard } from '@/features/training/components/PlanCard';
import { usePlans } from '@/features/training/hooks/useTraining';
import { SessionRow } from '@/features/workout/components/SessionRow';
import { WeekCard } from '@/features/schedule/components/WeekCard';
import { useWeek } from '@/features/schedule/useWeek';
import { useActiveSession, useRecentSessions } from '@/features/workout/hooks/useSessions';

const RECENT_PREVIEW = 3;
const RECENT_MAX = 30;

export default function TrainingScreen() {
  const router = useRouter();
  const plans = usePlans();
  const active = useActiveSession();
  const [showAll, setShowAll] = useState(false);
  const recent = useRecentSessions(RECENT_MAX);
  const week = useWeek();

  return (
    <TabScreen tab="training">
      <ScreenTitle sub={weekRange()} title="Dein Training" />

      {active && (
        <HeroCard glow={ampel.good}>
          <View style={styles.activeHead}>
            <IconBadge icon={ICONS.timer} shape="square" size={44} />
            <View style={styles.activeText}>
              <Text style={styles.overline}>Läuft gerade</Text>
              <Text numberOfLines={1} style={styles.activeName}>{active.name}</Text>
            </View>
          </View>
          <Button
            icon="▶"
            label="Fortsetzen"
            onPress={() => router.push({ pathname: '/workout/[id]', params: { id: String(active.id) } })}
          />
        </HeroCard>
      )}

      <WeekCard data={week} />

      <Card>
        <CardHeader
          action={
            plans.length > 0 ? (
              <Button label="Neu" onPress={() => router.push('/plan-form')} size="sm" variant="tertiary" />
            ) : undefined
          }
          icon={ICONS.plan}
          sub={plans.length === 0 ? undefined : `${plans.length} ${plans.length === 1 ? 'Plan' : 'Pläne'}`}
          title="Trainingspläne"
        />
        {plans.length === 0 ? (
          <EmptyState
            action={<Button label="Plan anlegen" onPress={() => router.push('/plan-form')} />}
            body="Lege deinen ersten Trainings- oder Reha-Plan an, oder lass dir vom AI-Planer einen vorschlagen."
            icon={ICONS.plan}
            title="Noch kein Plan"
          />
        ) : (
          <View style={styles.list}>
            {plans.map((plan) => (
              <PlanCard
                key={plan.id}
                plan={plan}
                onPress={() => router.push({ pathname: '/plan/[id]', params: { id: String(plan.id) } })}
              />
            ))}
          </View>
        )}
      </Card>

      {recent.length > 0 && (
        <View style={styles.recent}>
          <SectionTitle>Letzte Trainings</SectionTitle>
          <View>
            {(showAll ? recent : recent.slice(0, RECENT_PREVIEW)).map((session) => (
              <SessionRow
                key={session.id}
                session={session}
                onPress={() => router.push({ pathname: '/workout-finish', params: { id: String(session.id) } })}
              />
            ))}
          </View>
          {recent.length > RECENT_PREVIEW && (
            <Button
              label={showAll ? 'Weniger' : 'Alle anzeigen'}
              onPress={() => setShowAll(!showAll)}
              size="sm"
              variant="tertiary"
            />
          )}
        </View>
      )}
    </TabScreen>
  );
}

const MONTHS = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];

/** "7. bis 13. Dez" für die laufende Woche von Montag bis Sonntag. */
function weekRange(): string {
  const now = new Date();
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
  const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6);
  const from = monday.getMonth() === sunday.getMonth() ? `${monday.getDate()}.` : `${monday.getDate()}. ${MONTHS[monday.getMonth()]}`;
  return `Woche vom ${from} bis ${sunday.getDate()}. ${MONTHS[sunday.getMonth()]}`;
}

const styles = StyleSheet.create({
  recent: { gap: 6, paddingHorizontal: 4 },
  activeHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  activeText: { flex: 1, gap: 2 },
  overline: { ...typography.overline, color: ampel.good },
  activeName: { ...typography.h2, color: colors.text },
  // Interne Liste aus Plan-Karten innerhalb der Rahmen-Karte, eng gestapelt.
  list: { gap: 10 },
});
