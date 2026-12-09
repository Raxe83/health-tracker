import { useEffect } from 'react';

import { dialog } from '@/features/feedback/feedback';
import { useOnboarding } from '@/features/onboarding/OnboardingProvider';
import { applyOtaUpdate, checkForUpdate, openApk } from './useAppUpdate';

// Pro App-Start nur einmal prüfen, auch wenn die Komponente neu eingehängt wird.
let checked = false;

/** Prüft beim Start einmal auf Updates und fragt nur, wenn es wirklich eins gibt. Ohne Netz bleibt es still. Während der Einrichtung wird nicht gestört. */
export function UpdateCheckOnStart() {
  const { done } = useOnboarding();
  useEffect(() => {
    if (!done || checked) return;
    checked = true;
    checkForUpdate().then((state) => {
      if (state.kind === 'ota') {
        dialog('Update verfügbar', 'Eine neue Version der App ist bereit. Sie wird geladen, danach startet die App neu.', [
          { text: 'Später', style: 'cancel' },
          { text: 'Aktualisieren', onPress: () => void applyOtaUpdate().catch((e) => console.warn('Update fehlgeschlagen', e)) },
        ]);
      } else if (state.kind === 'apk') {
        dialog('Neue Version verfügbar', `Version ${state.release.version} steht zum Download bereit. Du installierst sie über die heruntergeladene Datei.`, [
          { text: 'Später', style: 'cancel' },
          { text: 'Herunterladen', onPress: () => void openApk(state.release) },
        ]);
      }
    });
  }, [done]);

  return null;
}
