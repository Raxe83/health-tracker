import { useRouter } from 'expo-router';
import { useState } from 'react';

import { TabScreen } from '@/components/TabScreen';
import { Card, CardHeader } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { ChipRow } from '@/components/ui/ChipRow';
import { EmptyState } from '@/components/ui/EmptyState';
import { LogItem } from '@/features/symptoms/components/LogItem';
import { TrendBars } from '@/features/symptoms/components/TrendBars';
import { useDailyTrend, useSymptomLogs, useSymptomTypes } from '@/features/symptoms/hooks/useSymptoms';

const TREND_DAYS = 14;

export default function LogScreen() {
  const router = useRouter();
  const types = useSymptomTypes();
  const [selectedId, setSelectedId] = useState<number | undefined>(undefined);
  // Ein archiviertes Symptom fällt automatisch auf "Alle" zurück.
  const typeId = types.some((t) => t.id === selectedId) ? selectedId : undefined;
  const logs = useSymptomLogs(typeId);
  const trend = useDailyTrend(typeId, TREND_DAYS);

  return (
    <TabScreen tab="log">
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

      <Card>
        <CardHeader sub="Höchster Wert pro Tag" title="Schmerz, 14 Tage" />
        <TrendBars days={trend} />
      </Card>

      <Card>
        <CardHeader sub={logs.length === 0 ? undefined : `${logs.length} Einträge`} title="Einträge" />
        {logs.length === 0 ? (
          <EmptyState body="Noch keine Einträge in diesem Filter." glyph="📓" title="Nichts geloggt" />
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
