import { Tabs, useRouter } from 'expo-router';
import { StyleSheet, Text } from 'react-native';

import { TabScreen } from '@/components/TabScreen';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { colors } from '@/constants/theme';
import { ReminderCard } from '@/features/reminders/ReminderCard';
import { TodayDashboard } from '@/features/dashboard/TodayDashboard';
import { TodayHero } from '@/features/dashboard/TodayHero';
import { useDashboard } from '@/features/dashboard/useDashboard';
import { LogItem } from '@/features/symptoms/components/LogItem';
import { TrendBars } from '@/features/symptoms/components/TrendBars';
import { useDailyTrend, useSymptomLogs, useSymptomTypes } from '@/features/symptoms/hooks/useSymptoms';
import { dayKey } from '@/utils/date';

export default function TodayScreen() {
  const router = useRouter();
  const dashboard = useDashboard();
  const types = useSymptomTypes();
  const logs = useSymptomLogs();
  const trend = useDailyTrend(undefined, 7);

  const today = dayKey(new Date());
  const todaysLogs = logs.filter((l) => dayKey(new Date(l.loggedAt)) === today);

  return (
    <TabScreen tab="home">
      {/* Gruß und Datum stehen in der Kopfzeile statt des Tab-Namens. */}
      <Tabs.Screen options={{ headerTitle: () => <TodayHero streak={dashboard.streak} /> }} />
      <ReminderCard />
      <TodayDashboard data={dashboard} />

      {types.length === 0 ? (
        <Card>
          <EmptyState
            action={<Button label="Symptom anlegen" onPress={() => router.push('/symptom-type')} />}
            body="Lege dein erstes Symptom an, das du dokumentieren willst, zum Beispiel Knie, Kopfschmerz oder Nebenhöhlen."
            glyph="🩹"
            title="Noch keine Symptome"
          />
        </Card>
      ) : (
        <>
          <Card>
            <CardHeader sub="Höchster Wert pro Tag" title="Schmerz, 7 Tage" />
            <TrendBars days={trend} />
          </Card>

          <Card>
            <CardHeader
              sub={todaysLogs.length === 0 ? undefined : `${todaysLogs.length} Einträge`}
              title="Heute geloggt"
            />
            {todaysLogs.length === 0 ? (
              <Text style={styles.hint}>Heute noch nichts eingetragen. Symptome trägst du im Tab Symptome über das Plus ein.</Text>
            ) : (
              todaysLogs.map((log) => (
                <LogItem
                  key={log.id}
                  log={log}
                  showDay={false}
                  onPress={() => router.push({ pathname: '/log-entry', params: { id: String(log.id) } })}
                />
              ))
            )}
          </Card>
        </>
      )}
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  hint: { color: colors.textMuted, fontSize: 14 },
});
