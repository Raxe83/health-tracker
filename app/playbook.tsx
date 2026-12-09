import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { ProgressFill } from '@/components/ui/ProgressFill';
import { SelectCard } from '@/components/ui/SelectCard';
import { colors, radius, spacing, typography } from '@/constants/theme';
import { dialog, toast } from '@/features/feedback/feedback';
import { MacroRing } from '@/features/nutrition/components/MacroRing';
import { useLeaveModal } from '@/hooks/useLeaveModal';

/** Wo die echten Dialoge in der App stecken, zum gezielten Nachtesten. */
const REAL_DIALOGS = [
  ['Training', 'Plan öffnen, Plan archivieren (rot) und Tag bearbeiten, Tag löschen'],
  ['Training', 'Training starten, während schon eins läuft'],
  ['Alle Tabs', 'Über dem Plus: Erste Schritte, Erinnerungen und Training läuft, solange etwas offen ist'],
  ['Training', 'Laufendes Training verwerfen'],
  ['Training', 'Abschließen mit nicht abgehakten Sätzen (drei Buttons), danach Als erledigt zählen'],
  ['Training', 'Planübung öffnen, Übung aus Plan entfernen'],
  ['Training', 'Eigene Übung bearbeiten, Übung archivieren'],
  ['Ernährung', 'Lebensmittel oder Gericht bearbeiten, archivieren'],
  ['Ernährung', 'Gericht mit AI-Vorschlag, wenn schon Zutaten drin sind (Rezept ersetzen?)'],
  ['Symptome', 'Eintrag öffnen, Eintrag löschen'],
  ['Account', 'Einstellungen: Key testen, Key entfernen'],
  ['Account', 'Erinnerung öffnen, Erinnerung löschen'],
  ['Account', 'Daten importieren (Daten ersetzen?), Einrichtung erneut durchlaufen'],
] as const;

const random = (max: number) => Math.round(Math.random() * max);

/**
 * Testumgebung nur für die Entwicklung: alle Dialog-Arten, Toasts, Sheets, Modals,
 * Animationen und das Onboarding als Testlauf, ohne echte Daten anzufassen.
 */
export default function PlaybookScreen() {
  const router = useRouter();
  const leave = useLeaveModal();
  const db = useSQLiteContext();

  const openExerciseSheet = async () => {
    const row = await db.getFirstAsync<{ id: number }>('SELECT id FROM exercise WHERE is_active = 1 ORDER BY id LIMIT 1');
    if (row) router.push({ pathname: '/exercise-detail', params: { id: String(row.id) } });
    else toast.error('Keine Übung vorhanden');
  };
  const [kcal, setKcal] = useState(1450);
  const [protein, setProtein] = useState(60);
  const [bar, setBar] = useState(0.4);
  const [choice, setChoice] = useState<'a' | 'b'>('a');
  const [cardKey, setCardKey] = useState(0);

  return (
    <ScrollView contentContainerStyle={styles.content} style={styles.screen}>
      <Text style={styles.intro}>
        Nur in der Entwicklung sichtbar. Alles hier ist eine Vorführung, gespeichert wird nur, wo es dabei steht.
      </Text>

      <Card>
        <CardHeader sub="Speichert nichts" title="Onboarding" />
        <Button label="Onboarding-Testlauf starten" onPress={() => router.push('/playbook-onboarding')} />
      </Card>

      <Card>
        <CardHeader sub="Zurück-Taste und Tippen daneben wirken wie Abbrechen" title="Dialoge" />
        <Button label="Hinweis mit OK" onPress={() => dialog('Gespeichert', 'Ein einfacher Hinweis mit einem Button.')} variant="secondary" />
        <Button
          label="Bestätigen"
          onPress={() =>
            dialog('Änderungen übernehmen?', 'Zwei Buttons nebeneinander, Abbrechen links.', [
              { text: 'Abbrechen', style: 'cancel' },
              { text: 'Übernehmen', onPress: () => toast.success('Übernommen') },
            ])
          }
          variant="secondary"
        />
        <Button
          label="Löschen (rot, vibriert)"
          onPress={() =>
            dialog('Eintrag löschen?', 'Das kann nicht rückgängig gemacht werden.', [
              { text: 'Abbrechen', style: 'cancel' },
              { text: 'Löschen', style: 'destructive', onPress: () => toast.deleted('Gelöscht (nur Vorführung)') },
            ])
          }
          variant="secondary"
        />
        <Button
          label="Drei Buttons untereinander"
          onPress={() =>
            dialog('3 Sätze sind nicht abgehakt', 'Für Muskeln, Volumen und Bestwerte zählen nur abgehakte Sätze.', [
              { text: 'Abbrechen', style: 'cancel' },
              { text: 'Nicht zählen', onPress: () => toast.info('Nicht gezählt') },
              { text: 'Als erledigt zählen', onPress: () => toast.success('Gezählt') },
            ])
          }
          variant="secondary"
        />
        <Button
          label="Zwei Dialoge nacheinander"
          onPress={() => {
            dialog('Erster Dialog', 'Nach dem Schließen kommt direkt der zweite.');
            dialog('Zweiter Dialog', 'Dialoge stehen in einer Warteschlange.');
          }}
          variant="secondary"
        />
      </Card>

      <Card>
        <CardHeader sub="Oben, verschwinden nach gut zwei Sekunden oder beim Antippen" title="Toasts" />
        <View style={styles.row}>
          <View style={styles.flex}>
            <Button label="Erfolg" onPress={() => toast.success('Messung gespeichert')} size="sm" variant="secondary" />
          </View>
          <View style={styles.flex}>
            <Button label="Fehler" onPress={() => toast.error('Das hat nicht geklappt')} size="sm" variant="secondary" />
          </View>
          <View style={styles.flex}>
            <Button label="Info" onPress={() => toast.info('Übung übersprungen')} size="sm" variant="secondary" />
          </View>
        </View>
        <Button label="Gelöscht (rot, Papierkorb)" onPress={() => toast.deleted('Erinnerung gelöscht')} size="sm" variant="secondary" />
        <Button
          label="Drei schnell hintereinander"
          onPress={() => {
            toast.info('Eins');
            setTimeout(() => toast.info('Zwei'), 400);
            setTimeout(() => toast.success('Drei, der letzte bleibt'), 800);
          }}
          size="sm"
          variant="tertiary"
        />
      </Card>

      <Card>
        <CardHeader sub="Ringe und Balken laufen weich auf den neuen Wert" title="Animationen" />
        <View style={styles.rings}>
          <MacroRing goal={2200} kind="kcal" size={120} value={kcal} />
          <MacroRing goal={130} kind="protein" size={120} value={protein} />
        </View>
        <View style={styles.track}>
          <ProgressFill ratio={bar} style={styles.fill} />
        </View>
        <Button
          label="Neue Zufallswerte"
          onPress={() => {
            setKcal(random(2600));
            setProtein(random(150));
            setBar(Math.random());
          }}
          size="sm"
          variant="secondary"
        />
        <Text style={styles.caption}>Kalorien über 2200 färben den Ring rot. Kacheln federn beim Antippen:</Text>
        <View style={styles.row}>
          <SelectCard compact onPress={() => setChoice('a')} selected={choice === 'a'} sub="Kachel A" title="Gym" />
          <SelectCard compact onPress={() => setChoice('b')} selected={choice === 'b'} sub="Kachel B" title="Zuhause" />
        </View>
        <Button label="Karte neu einblenden" onPress={() => setCardKey((k) => k + 1)} size="sm" variant="tertiary" />
      </Card>

      <Card key={cardKey}>
        <CardHeader sub={`Eingeblendet ${cardKey + 1}x`} title="Diese Karte gleitet herein" />
      </Card>

      <Card>
        <CardHeader sub="Echte Seiten der App" title="Sheets und Modals" />
        <Button label="Sheet: Wochentag (Montag)" onPress={() => router.push({ pathname: '/schedule-day', params: { weekday: '0' } })} variant="secondary" />
        <Text style={styles.warn}>Achtung: Eine Auswahl im Sheet ändert wirklich deinen Wochenplan. Zum Testen nach unten wegziehen.</Text>
        <Button label="Sheet: Erste Schritte" onPress={() => router.push('/getting-started')} variant="secondary" />
        <Button label="Sheet: Erinnerungen heute (Abhaken wirkt echt)" onPress={() => router.push('/reminders-today')} variant="secondary" />
        <Button label="Detail-Sheet: Trainierte Muskeln" onPress={() => router.push('/muscles-week')} variant="secondary" />
        <Button label="Detail-Sheet: Übung" onPress={openExerciseSheet} variant="secondary" />
        <Button label="Modal: Messung eintragen" onPress={() => router.push('/body-entry')} variant="secondary" />
        <Button label="Vollbild: Barcode scannen" onPress={() => router.push('/barcode-scan')} variant="secondary" />
      </Card>

      <Card>
        <CardHeader sub="Schließt dieses Modal und öffnet den Tab" title="Aus einem Modal in einen Tab" />
        <Button label="Zum Tab Training" onPress={() => leave('/training')} variant="secondary" />
        <Button label="Zur Übungsbibliothek im Training-Stack" onPress={() => leave('/exercises')} variant="secondary" />
      </Card>

      <Card>
        <CardHeader sub="Mit echten Daten, also bewusst bestätigen oder abbrechen" title="Echte Dialoge in der App" />
        {REAL_DIALOGS.map(([tab, text]) => (
          <View key={text} style={styles.item}>
            <Text style={styles.tag}>{tab}</Text>
            <Text style={styles.itemText}>{text}</Text>
          </View>
        ))}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  intro: { ...typography.caption, color: colors.textMuted },
  row: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
  rings: { flexDirection: 'row', justifyContent: 'space-around' },
  track: { height: 10, borderRadius: radius.pill, backgroundColor: colors.surfaceRaised, overflow: 'hidden' },
  fill: { borderRadius: radius.pill, backgroundColor: colors.accent },
  caption: { ...typography.caption, color: colors.textMuted },
  warn: { ...typography.caption, color: colors.warning },
  item: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  tag: {
    ...typography.caption,
    color: colors.onAccent,
    backgroundColor: colors.accent,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.xs,
    overflow: 'hidden',
    minWidth: 72,
    textAlign: 'center',
  },
  itemText: { ...typography.caption, color: colors.text, flex: 1 },
});
