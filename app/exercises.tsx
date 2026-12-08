import { useRouter } from 'expo-router';
import { StyleSheet, Text } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card, SectionTitle } from '@/components/ui/Card';
import { KeyboardForm } from '@/components/ui/KeyboardForm';
import { colors } from '@/constants/theme';
import { ExerciseList } from '@/features/training/components/ExerciseList';
import { useCatalogImport } from '@/features/training/hooks/useCatalogImport';

export default function ExercisesScreen() {
  const router = useRouter();
  const catalog = useCatalogImport();

  return (
    <KeyboardForm footer={<Button label="Neue Übung" onPress={() => router.push('/exercise-form')} />}>
      {catalog.imported === 0 && (
        <Card>
          <SectionTitle>Übungskatalog</SectionTitle>
          <Text style={styles.text}>
            Über 800 Übungen für Gym, frei und zu Hause, mit Muskeln, Equipment, Ausführungsschritten und Bildern.
            Die Texte sind auf Englisch, die Bilder werden bei Bedarf aus dem Internet geladen. Alles Übrige bleibt lokal.
          </Text>
          {catalog.error && <Text style={styles.error}>{catalog.error}</Text>}
          <Button disabled={catalog.busy} label={catalog.busy ? 'Importiere ...' : 'Katalog importieren'} onPress={catalog.start} />
        </Card>
      )}
      <ExerciseList
        key={catalog.version}
        onSelect={(e) => router.push({ pathname: '/exercise-detail', params: { id: String(e.id) } })}
      />
    </KeyboardForm>
  );
}

const styles = StyleSheet.create({
  text: { color: colors.text, fontSize: 14, lineHeight: 20 },
  error: { color: colors.danger, fontSize: 14 },
});
