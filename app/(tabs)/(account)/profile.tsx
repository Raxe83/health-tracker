import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { FormInput } from '@/components/ui/FormInput';
import { KeyboardForm } from '@/components/ui/KeyboardForm';
import { NumberField } from '@/components/ui/NumberField';
import { colors, spacing, typography } from '@/constants/theme';
import { useProfile } from '@/features/profile/ProfileProvider';
import { BodyMap } from '@/features/training/components/BodyMap';
import type { Gender, Profile } from '@/features/profile/profileRepository';
import { toast } from '@/features/feedback/feedback';

/** Profil-Screen: Name, Geschlecht, Geburtsjahr und Körpergröße. Das Geschlecht steuert die Körperfigur in der ganzen App. */
export default function ProfileScreen() {
  const router = useRouter();
  const { profile, update } = useProfile();
  const [draft, setDraft] = useState<Profile>(profile);

  const patch = (changes: Partial<Profile>) => setDraft((prev) => ({ ...prev, ...changes }));

  const save = async () => {
    await update(draft);
    toast.success('Profil gespeichert');
    router.back();
  };

  const greeting = draft.name?.trim() ? `Hallo, ${draft.name.trim()}` : 'Dein Profil';

  return (
    <KeyboardForm footer={<Button label="Speichern" onPress={save} />}>
      <Card hero>
        <CardHeader sub="So sieht dich die App" title={greeting} />
        <View style={styles.preview}>
          <BodyMap height={200} primary={[]} secondary={[]} />
        </View>
        <Text style={styles.hint}>
          Die Figur in Übungen, Trainings und Auswertungen folgt dem hier gewählten Geschlecht.
        </Text>
      </Card>

      <Card>
        <CardHeader title="Grunddaten" />
        <FormInput
          autoCapitalize="words"
          onChangeText={(name) => patch({ name: name.length > 0 ? name : null })}
          placeholder="Name"
          value={draft.name ?? ''}
        />
        <View style={styles.row}>
          <Chip
            label="Männlich"
            onPress={() => patch({ gender: 'male' as Gender })}
            selected={draft.gender === 'male'}
          />
          <Chip
            label="Weiblich"
            onPress={() => patch({ gender: 'female' as Gender })}
            selected={draft.gender === 'female'}
          />
        </View>
        <NumberField
          label="Geburtsjahr"
          max={new Date().getFullYear()}
          min={1900}
          onChange={(v) => patch({ birthYear: v })}
          value={draft.birthYear}
        />
        <NumberField
          label="Körpergröße"
          max={260}
          min={100}
          onChange={(v) => patch({ heightCm: v })}
          unit="cm"
          value={draft.heightCm}
        />
      </Card>
    </KeyboardForm>
  );
}

const styles = StyleSheet.create({
  preview: { alignItems: 'center', paddingVertical: spacing.sm },
  hint: { ...typography.caption, color: colors.textMuted },
  row: { flexDirection: 'row', gap: spacing.sm },
});
