import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';


import { Button } from '@/components/ui/Button';
import { Card, SectionTitle } from '@/components/ui/Card';
import { FormInput } from '@/components/ui/FormInput';
import { KeyboardForm } from '@/components/ui/KeyboardForm';
import { NumberField } from '@/components/ui/NumberField';
import { colors } from '@/constants/theme';
import { testApiKey } from '@/features/nutrition/aiMeal';
import { clearApiKey, getApiKey, saveApiKey } from '@/features/settings/apiKey';
import { getPainThreshold, setPainThreshold } from '@/features/settings/settingsRepository';
import { dialog, toast } from '@/features/feedback/feedback';

export default function SettingsScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const [threshold, setThreshold] = useState<number | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [hasKey, setHasKey] = useState(false);
  const [keyInput, setKeyInput] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([getPainThreshold(db), getApiKey()]).then(([value, key]) => {
      if (!active) return;
      setThreshold(value);
      setHasKey(Boolean(key));
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, [db]);

  // Das Zahlenfeld übernimmt seinen Startwert nur beim Mounten, daher erst nach dem Laden rendern.
  if (!loaded) return null;

  const save = async () => {
    await setPainThreshold(db, Math.min(10, Math.max(1, threshold ?? 4)));
    if (keyInput.trim()) await saveApiKey(keyInput);
    toast.success('Einstellungen gespeichert');
    router.back();
  };

  // Prüft den eingetragenen oder gespeicherten Key direkt bei Google.
  const checkKey = async () => {
    const key = keyInput.replace(/\s+/g, '') || (await getApiKey()) || '';
    if (!key) {
      dialog('Kein Key', 'Trage zuerst einen Key ein.');
      return;
    }
    const problem = await testApiKey(key);
    // Nur Länge und Rand des Keys zeigen, damit man alten und neuen Key unterscheiden kann.
    const info = `Geprüfter Key: ${key.length} Zeichen, Anfang ${key.slice(0, 3)}, Ende ${key.slice(-3)}`;
    dialog(problem ? 'Key funktioniert nicht' : 'Key funktioniert', `${problem ?? 'Google hat den Key akzeptiert.'}\n\n${info}`);
  };

  const removeKey = () =>
    dialog('API-Key entfernen?', 'Die Foto-AI funktioniert danach nicht mehr, bis du einen neuen Key einträgst.', [
      { text: 'Abbrechen', style: 'cancel' },
      {
        text: 'Entfernen',
        style: 'destructive',
        onPress: async () => {
          await clearApiKey();
          setHasKey(false);
          toast.deleted('API-Key entfernt');
        },
      },
    ]);

  return (
    <KeyboardForm footer={<Button label="Speichern" onPress={save} />}>
      <Card>
        <SectionTitle>Profil</SectionTitle>
        <Text style={styles.hint}>
          Name, Geschlecht, Geburtsjahr und Körpergröße. Das Geschlecht bestimmt, welcher Körper in der ganzen App gezeichnet wird.
        </Text>
        <Button label="Profil öffnen" onPress={() => router.push('/profile')} variant="secondary" />
      </Card>
      <Card>
        <SectionTitle>Schmerz-Warnung</SectionTitle>
        <NumberField label="Warnen ab Schmerz" max={10} min={1} onChange={setThreshold} value={threshold} />
        <Text style={styles.hint}>
          Ab diesem Wert (0 bis 10) warnt die App im Training und schlägt vor, das Gewicht zu senken.
          Nur eine Orientierung, kein Ersatz für Arzt oder Physio.
        </Text>
      </Card>
      <Card>
        <SectionTitle>Foto-AI (Gemini API-Key)</SectionTitle>
        <Text style={styles.status}>{hasKey ? 'Key gespeichert' : 'Noch kein Key'}</Text>
        <FormInput
          autoCapitalize="none"
          autoCorrect={false}
          onChangeText={setKeyInput}
          placeholder={hasKey ? 'Neuen Key eintragen (optional)' : 'AIza...'}
          secureTextEntry
          value={keyInput}
        />
        <Text style={styles.hint}>
          Der Key bleibt verschlüsselt auf diesem Handy. Beim Foto-Scan wird nur das Foto an Google (Gemini) gesendet,
          deine Daten bleiben lokal. Die Nährwerte sind eine Schätzung, prüfe und korrigiere sie vor dem Speichern.
        </Text>
        <Button label="Key testen" onPress={checkKey} variant="secondary" />
        {hasKey && <Button label="Key entfernen" onPress={removeKey} variant="danger" />}
      </Card>
    </KeyboardForm>
  );
}

const styles = StyleSheet.create({
  status: { color: colors.text, fontSize: 15 },
  hint: { color: colors.textMuted, fontSize: 13, lineHeight: 18 },
});
