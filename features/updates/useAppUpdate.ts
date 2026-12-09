import Constants from 'expo-constants';
import * as Updates from 'expo-updates';
import { useCallback, useState } from 'react';
import { Linking } from 'react-native';

import { fetchNewerApk, type ApkRelease } from './apkRelease';

export const APP_VERSION = Constants.expoConfig?.version ?? '1.0.0';

export type UpdateState =
  | { kind: 'idle' }
  | { kind: 'checking' }
  | { kind: 'current' }
  | { kind: 'ota' }
  | { kind: 'apk'; release: ApkRelease }
  | { kind: 'working' }
  | { kind: 'error'; message: string };

/** Ergebnis einer Prüfung, unabhängig vom Zustand eines Bildschirms (auch für den Start-Check). */
export async function checkForUpdate(): Promise<UpdateState> {
  // Eine neue APK hat Vorrang: Sie bringt auch Änderungen am nativen Teil mit, die ein OTA-Update nicht kann.
  const release = await fetchNewerApk(APP_VERSION);
  if (release) return { kind: 'apk', release };
  // In der Entwicklung und in Builds ohne Update-Kanal gibt es keine OTA-Updates.
  if (!Updates.isEnabled) return { kind: 'current' };
  try {
    const result = await Updates.checkForUpdateAsync();
    return result.isAvailable ? { kind: 'ota' } : { kind: 'current' };
  } catch (e) {
    console.warn('Update-Prüfung fehlgeschlagen', e);
    return { kind: 'error', message: 'Keine Verbindung zum Update-Server.' };
  }
}

/** Lädt ein OTA-Update und startet die App damit neu. */
export async function applyOtaUpdate(): Promise<void> {
  await Updates.fetchUpdateAsync();
  await Updates.reloadAsync();
}

/** Öffnet den Download der neuen APK im Browser, Android fragt danach selbst nach der Installation. */
export const openApk = (release: ApkRelease) => Linking.openURL(release.url);

/** Zustand und Aktionen für die Update-Karte im Account-Tab. */
export function useAppUpdate() {
  const [state, setState] = useState<UpdateState>({ kind: 'idle' });

  const check = useCallback(async () => {
    setState({ kind: 'checking' });
    setState(await checkForUpdate());
  }, []);

  const install = useCallback(async () => {
    if (state.kind === 'apk') {
      await openApk(state.release);
      return;
    }
    setState({ kind: 'working' });
    try {
      await applyOtaUpdate();
    } catch (e) {
      console.warn('Update fehlgeschlagen', e);
      setState({ kind: 'error', message: 'Das Update konnte nicht geladen werden.' });
    }
  }, [state]);

  return { state, check, install };
}
