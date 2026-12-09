import { useRouter } from 'expo-router';

import { SpeedDial, type SpeedDialAction } from '@/components/ui/SpeedDial';
import { useSymptomTypes } from '@/features/symptoms/hooks/useSymptoms';
import { useStartFree } from '@/features/workout/hooks/useStartFree';
import { FloatingShortcuts } from './FloatingShortcuts';
import { ICONS, symptomIcon } from './icons';

export type QuickActionTab = 'home' | 'training' | 'nutrition' | 'log' | 'account';

/** Schnellaktionen: Die Auswahl hängt vom aktuellen Tab ab. */
export function QuickActionFab({ tab }: { tab: QuickActionTab }) {
  const router = useRouter();
  const types = useSymptomTypes();
  const startFree = useStartFree();

  const symptomActions: SpeedDialAction[] = [
    ...types.map((type) => ({
      key: `log-${type.id}`,
      label: `${type.name} loggen`,
      icon: symptomIcon(type.name),
      onPress: () => router.push({ pathname: '/log-entry', params: { typeId: String(type.id) } }),
      onLongPress: () => router.push({ pathname: '/symptom-type', params: { id: String(type.id) } }),
    })),
    { key: 'new-symptom', icon: ICONS.newSymptom, label: 'Neues Symptom', onPress: () => router.push('/symptom-type') },
  ];
  const symptomCaption = types.length > 0 ? 'Lang drücken: Symptom bearbeiten' : undefined;

  const freeWorkout: SpeedDialAction = { key: 'free', icon: ICONS.freeWorkout, label: 'Freies Training starten', onPress: startFree };

  let actions: SpeedDialAction[];
  let caption: string | undefined;

  switch (tab) {
    case 'training':
      actions = [
        { key: 'week', icon: ICONS.week, label: 'Woche planen', onPress: () => router.push('/week-plan') },
        { key: 'plan', icon: ICONS.plan, label: 'Training erstellen', onPress: () => router.push('/plan-form') },
        freeWorkout,
        { key: 'library', icon: ICONS.library, label: 'Übungsbibliothek', onPress: () => router.push('/exercises') },
      ];
      break;
    case 'nutrition':
      actions = [
        { key: 'barcode', icon: ICONS.barcode, label: 'Barcode scannen', onPress: () => router.push('/barcode-scan') },
        { key: 'photo', icon: ICONS.photo, label: 'AI-Foto', onPress: () => router.push('/meal-photo') },
        { key: 'recipes', icon: ICONS.recipes, label: 'Rezepte', onPress: () => router.push('/recipes') },
      ];
      break;
    case 'account':
      actions = [
        { key: 'weight', icon: ICONS.body, label: 'Gewicht eintragen', onPress: () => router.push({ pathname: '/body-entry', params: { kind: 'weight' } }) },
        { key: 'thigh', icon: ICONS.thigh, label: 'Oberschenkel messen', onPress: () => router.push({ pathname: '/body-entry', params: { kind: 'thigh' } }) },
        { key: 'calf', icon: ICONS.calf, label: 'Wade messen', onPress: () => router.push({ pathname: '/body-entry', params: { kind: 'calf' } }) },
        { key: 'knee', icon: ICONS.knee, label: 'Knie messen', onPress: () => router.push({ pathname: '/body-entry', params: { kind: 'knee' } }) },
      ];
      break;
    case 'log':
      actions = symptomActions;
      caption = symptomCaption;
      break;
    default:
      // Heute: Symptome werden im Tab Symptome eingetragen, hier bleibt nur das Anlegen.
      actions = [
        ...symptomActions.filter((a) => a.key === 'new-symptom'),
        { key: 'meal', icon: ICONS.meal, label: 'Mahlzeit hinzufügen', onPress: () => router.push('/food-picker') },
        { key: 'body', icon: ICONS.body, label: 'Gewicht und Maße', onPress: () => router.push('/body-entry') },
        freeWorkout,
      ];
  }

  return <SpeedDial actions={actions} caption={caption} extras={<FloatingShortcuts />} />;
}
