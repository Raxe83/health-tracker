import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { TabScreen } from '@/components/TabScreen';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, SectionTitle } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { colors, typography } from '@/constants/theme';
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
      {active && (
        <Card hero>
          <CardHeader sub="Dort weitermachen, wo du aufgehört hast" title="Laufendes Training" />
          <Text style={styles.activeName}>{active.name}</Text>
          <Button
            icon="▶"
            label="Fortsetzen"
            onPress={() => router.push({ pathname: '/workout/[id]', params: { id: String(active.id) } })}
          />
        </Card>
      )}

      <WeekCard data={week} />

      <Card>
        <CardHeader
          action={
            plans.length > 0 ? (
              <Button label="Neu" onPress={() => router.push('/plan-form')} size="sm" variant="tertiary" />
            ) : undefined
          }
          sub={plans.length === 0 ? undefined : `${plans.length} ${plans.length === 1 ? 'Plan' : 'Pläne'}`}
          title="Trainingspläne"
        />
        {plans.length === 0 ? (
          <EmptyState
            action={<Button label="Plan anlegen" onPress={() => router.push('/plan-form')} />}
            body="Lege deinen ersten Trainings- oder Reha-Plan an, oder lass dir vom AI-Planer einen vorschlagen."
            glyph="🏋"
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

const styles = StyleSheet.create({
  activeName: { ...typography.h3, color: colors.text },
  // Interne Liste aus Plan-Karten innerhalb der Rahmen-Karte, eng gestapelt.
  list: { gap: 10 },
  // Verlauf bewusst ohne Karte, damit er hinter Woche und Plänen zurücktritt.
  recent: { gap: 6, paddingHorizontal: 4 },
});
