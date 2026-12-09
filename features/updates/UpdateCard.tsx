import { StyleSheet, Text } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { colors, typography } from '@/constants/theme';
import { ICONS } from '@/features/quick-actions/icons';
import { APP_VERSION, useAppUpdate, type UpdateState } from './useAppUpdate';

function message(state: UpdateState): string {
  switch (state.kind) {
    case 'checking':
      return 'Suche nach Updates ...';
    case 'current':
      return 'Du hast die neueste Version.';
    case 'ota':
      return 'Ein Update ist verfügbar. Es wird in wenigen Sekunden geladen, die App startet danach neu.';
    case 'apk':
      return `Version ${state.release.version} ist verfügbar. Du lädst sie als Datei herunter und installierst sie.`;
    case 'working':
      return 'Update wird geladen ...';
    case 'error':
      return state.message;
    default:
      return 'Prüft, ob es eine neuere Version gibt.';
  }
}

/** Version der App und Suche nach Updates im Account-Tab. */
export function UpdateCard() {
  const { state, check, install } = useAppUpdate();
  const available = state.kind === 'ota' || state.kind === 'apk';
  const busy = state.kind === 'checking' || state.kind === 'working';

  return (
    <Card>
      <CardHeader icon={ICONS.update} sub={`Version ${APP_VERSION}`} title="App-Update" />
      <Text style={styles.hint}>{message(state)}</Text>
      {available ? (
        <Button disabled={busy} label={state.kind === 'apk' ? 'Neue Version herunterladen' : 'Jetzt aktualisieren'} onPress={install} />
      ) : (
        <Button disabled={busy} label="Nach Updates suchen" onPress={check} variant="secondary" />
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  hint: { ...typography.caption, color: colors.textMuted },
});
