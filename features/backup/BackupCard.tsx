import { reloadAppAsync } from 'expo';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Alert, StyleSheet, Text } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { colors, typography } from '@/constants/theme';
import { exportBackup, pickBackup, restoreBackup } from './backup';
import { BackupError } from './checkBackup';

/** Datensicherung im Account-Tab: alles exportieren und auf diesem oder einem anderen Gerät einspielen. */
export function BackupCard() {
  const db = useSQLiteContext();
  const [busy, setBusy] = useState(false);

  const run = async (task: () => Promise<void>, failure: string) => {
    setBusy(true);
    try {
      await task();
    } catch (e) {
      console.warn(failure, e);
      Alert.alert(failure, e instanceof BackupError ? e.message : 'Versuche es noch einmal.');
    } finally {
      setBusy(false);
    }
  };

  const restore = (uri: string) =>
    run(async () => {
      await restoreBackup(db, uri);
      // Neustart, damit Profil, Listen und Erinnerungen die neuen Daten laden.
      Alert.alert('Daten importiert', 'Die App startet jetzt neu.', [{ text: 'OK', onPress: () => reloadAppAsync() }], {
        cancelable: false,
      });
    }, 'Import fehlgeschlagen');

  const importData = () =>
    run(async () => {
      const uri = await pickBackup();
      if (!uri) return;
      Alert.alert('Daten ersetzen?', 'Alle aktuellen Daten in dieser App werden durch die Sicherung ersetzt.', [
        { text: 'Abbrechen', style: 'cancel' },
        { text: 'Ersetzen', style: 'destructive', onPress: () => restore(uri) },
      ]);
    }, 'Import fehlgeschlagen');

  return (
    <Card>
      <CardHeader sub="Alles liegt nur auf diesem Handy" title="Datensicherung" />
      <Button
        disabled={busy}
        label="Daten exportieren"
        onPress={() => run(() => exportBackup(db), 'Export fehlgeschlagen')}
        variant="secondary"
      />
      <Button disabled={busy} label="Daten importieren" onPress={importData} variant="secondary" />
      <Text style={styles.hint}>
        Die Datei enthält deine Gesundheitsdaten, bewahre sie sicher auf. Den AI-Key trägst du auf einem neuen Gerät
        selbst wieder ein.
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  hint: { ...typography.caption, color: colors.textMuted },
});
