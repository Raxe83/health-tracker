import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { FormInput } from '@/components/ui/FormInput';
import { colors, radius, spacing } from '@/constants/theme';
import { useExerciseNotes } from '../hooks/useExerciseNotes';

type Props = { exerciseId: number; sessionId: number };

/**
 * Notizen zu einer Übung, zum Beispiel Geräteeinstellung oder Knie-Hinweise.
 * Angeheftete Notizen erscheinen bei jeder Einheit mit dieser Übung, die anderen nur heute.
 */
export function ExerciseNotes({ exerciseId, sessionId }: Props) {
  const n = useExerciseNotes(exerciseId, sessionId);

  return (
    <View style={styles.wrap}>
      {n.notes.map((note) => (
        <View key={note.id} style={[styles.note, note.pinned && styles.notePinned]}>
          <Text style={styles.text}>{note.text}</Text>
          <View style={styles.row}>
            <Pressable onPress={() => n.togglePin(note)} style={styles.link}>
              <Text style={styles.linkText}>{note.pinned ? 'Angeheftet, lösen' : 'Nur heute, anheften'}</Text>
            </Pressable>
            <Pressable onPress={() => n.remove(note)} style={styles.link}>
              <Text style={styles.remove}>Löschen</Text>
            </Pressable>
          </View>
        </View>
      ))}

      {n.adding ? (
        <View style={styles.form}>
          <FormInput
            autoFocus
            multiline
            onChangeText={n.setDraft}
            placeholder="z. B. Sitzhöhe 4, Knie nur bis 90 Grad"
            value={n.draft}
          />
          <Chip label="Bei jeder Einheit anzeigen" onPress={() => n.setPinNew(!n.pinNew)} selected={n.pinNew} />
          <View style={styles.row}>
            <View style={styles.flex}>
              <Button label="Abbrechen" onPress={() => n.setAdding(false)} variant="secondary" />
            </View>
            <View style={styles.flex}>
              <Button disabled={!n.draft.trim()} label="Speichern" onPress={n.add} />
            </View>
          </View>
        </View>
      ) : (
        <Pressable onPress={() => n.setAdding(true)} style={styles.link}>
          <Text style={styles.linkText}>+ Notiz hinzufügen</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  note: {
    backgroundColor: colors.surfaceRaised,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  notePinned: { borderLeftWidth: 3, borderLeftColor: colors.accent },
  text: { color: colors.text, fontSize: 14, lineHeight: 20 },
  row: { flexDirection: 'row', gap: spacing.sm, justifyContent: 'space-between' },
  flex: { flex: 1 },
  form: { gap: spacing.sm },
  link: { minHeight: 40, justifyContent: 'center' },
  linkText: { color: colors.accent, fontSize: 14, fontWeight: '500' },
  remove: { color: colors.danger, fontSize: 14 },
});
