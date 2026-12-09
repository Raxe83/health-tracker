import { useRouter } from 'expo-router';
import { useState } from 'react';

import { TabScreen } from '@/components/TabScreen';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { ChipRow } from '@/components/ui/ChipRow';
import { EmptyState } from '@/components/ui/EmptyState';
import { ScreenTitle } from '@/components/ui/ScreenTitle';
import { ICONS } from '@/features/quick-actions/icons';
import { LogItem } from '@/features/symptoms/components/LogItem';
import { SymptomHero } from '@/features/symptoms/components/SymptomHero';
import { useDailyTrend, useSymptomLogs, useSymptomTypes, useTrendByType } from '@/features/symptoms/hooks/useSymptoms';
import { dayKey } from '@/utils/date';

const TREND_DAYS = 14;

export default function LogScreen() {
  const router = useRouter();
  const types = useSymptomTypes();
  const [selectedId, setSelectedId] = useState<number | undefined>(undefined);
  // Ein archiviertes Symptom fällt automatisch auf "Alle" zurück.
  const typeId = types.some((t) => t.id === selectedId) ? selectedId : undefined;
  const logs = useSymptomLogs(typeId);
  const trend = useDailyTrend(typeId, TREND_DAYS);
  const byType = useTrendByType(TREND_DAYS);
  const today = dayKey(new Date());
  const todayCount = logs.filter((l) => dayKey(new Date(l.loggedAt)) === today).length;
  const selected = types.find((t) => t.id === typeId);

  // Ohne angelegtes Symptom gibt es nichts zu zeigen: erst eins anlegen.
  if (types.length === 0) {
    return (
      <TabScreen tab="log">
        <ScreenTitle sub="Dein Schmerz- und Symptomtagebuch" title="Symptome" />
        <Card>
          <EmptyState
            action={<Button label="Symptom anlegen" onPress={() => router.push('/symptom-type')} />}
            body="Lege dein erstes Symptom an, zum Beispiel Knie, Kopfschmerz oder Nebenhöhlen. Danach trägst du hier Werte ein und siehst den Verlauf."
            icon={ICONS.symptom}
            title="Noch keine Symptome"
          />
        </Card>
      </TabScreen>
    );
  }

  return (
    <TabScreen tab="log">
      <ScreenTitle sub={`Letzte ${TREND_DAYS} Tage`} title={selected?.name ?? 'Alle Symptome'} />

      {/* Seitlich scrollbare Filterleiste: so passen auch viele Symptomtypen nebeneinander, ohne zu umbrechen. */}
      <ChipRow scroll>
        <Chip label="Alle" selected={typeId === undefined} onPress={() => setSelectedId(undefined)} />
        {types.map((type) => (
          <Chip
            key={type.id}
            label={type.name}
            selected={typeId === type.id}
            onPress={() => setSelectedId(type.id)}
          />
        ))}
      </ChipRow>

      <SymptomHero byType={typeId === undefined && types.length > 1 ? byType : undefined} todayCount={todayCount} trend={trend} />

      <Card>
        <CardHeader
          icon={ICONS.notes}
          sub={logs.length === 0 ? undefined : `${logs.length} Einträge`}
          title="Einträge"
        />
        {logs.length === 0 ? (
          <EmptyState body="Noch keine Einträge in diesem Filter." icon={ICONS.notes} title="Nichts geloggt" />
        ) : (
          logs.map((log) => (
            <LogItem
              key={log.id}
              log={log}
              onPress={() => router.push({ pathname: '/log-entry', params: { id: String(log.id) } })}
            />
          ))
        )}
      </Card>
    </TabScreen>
  );
}
