import { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import Body, { type ExtendedBodyPart, type Slug } from 'react-native-body-highlighter';

import { colors } from '@/constants/theme';
import { useProfile } from '@/features/profile/ProfileProvider';
import type { MuscleKey } from '../muscles';

/**
 * Zeigt Vorder- und Rückansicht nebeneinander, mit markierten Hauptmuskeln (Vollton)
 * und Hilfsmuskeln (blasser). Die Figur folgt dem Geschlecht aus dem Profil.
 */

// Nicht alle Schlüssel haben ein Gegenstück in der Bibliothek. "lats" markieren wir über "upper-back",
// "shoulders" über "deltoids". Für Abduktoren gibt es keine eigene Fläche; wir fallen auf das Gesäß zurück,
// da die Abduktoren dort optisch am nächsten liegen.
const SLUG: Record<MuscleKey, Slug | null> = {
  chest: 'chest',
  shoulders: 'deltoids',
  biceps: 'biceps',
  triceps: 'triceps',
  forearms: 'forearm',
  abs: 'abs',
  obliques: 'obliques',
  traps: 'trapezius',
  lats: 'upper-back',
  lower_back: 'lower-back',
  glutes: 'gluteal',
  quads: 'quadriceps',
  hamstrings: 'hamstring',
  adductors: 'adductors',
  abductors: 'gluteal',
  calves: 'calves',
};

type Props = {
  primary: MuscleKey[];
  secondary?: MuscleKey[];
  /** Höhe in Pixeln je Figur. Die Gesamtbreite ergibt sich aus zwei Figuren nebeneinander. */
  height?: number;
};

const BASE_HEIGHT = 400;
// Kräftiger als die Kartenfläche, damit die Figur auf dunklem Grund klar erkennbar ist.
const IDLE = '#3A3A42';
// Hilfsmuskeln als mittleres Lime statt fast unsichtbarem Hauch.
const SECONDARY = 'rgba(198,244,50,0.42)';

export function BodyMap({ primary, secondary = [], height = 120 }: Props) {
  const { profile } = useProfile();
  const scale = height / BASE_HEIGHT;

  // Hauptmuskeln bekommen Intensity 2 (Vollton), Hilfsmuskeln Intensity 1 (blasse Variante).
  // Haupt überschreibt Hilf, falls ein Schlüssel in beiden Listen auftaucht.
  const data = useMemo<ExtendedBodyPart[]>(() => {
    const map = new Map<Slug, ExtendedBodyPart>();
    for (const key of secondary) {
      const slug = SLUG[key];
      if (slug) map.set(slug, { slug, intensity: 1 });
    }
    for (const key of primary) {
      const slug = SLUG[key];
      if (slug) map.set(slug, { slug, intensity: 2 });
    }
    return [...map.values()];
  }, [primary, secondary]);

  // scale.width ergibt 200*scale; wir reservieren etwas Puffer gegen gelegentliche Clipping-Kanten.
  const figureWidth = Math.round(200 * scale);

  return (
    // Die Bibliothek legt auf jede Fläche ein onPress. Ohne "none" schluckt die Figur den Tipp auf ihre Umgebung.
    <View pointerEvents="none" style={styles.row}>
      <View style={{ width: figureWidth, height }}>
        <Body
          border="none"
          colors={[SECONDARY, colors.accent]}
          data={data}
          defaultFill={IDLE}
          gender={profile.gender}
          scale={scale}
          side="front"
        />
      </View>
      <View style={{ width: figureWidth, height }}>
        <Body
          border="none"
          colors={[SECONDARY, colors.accent]}
          data={data}
          defaultFill={IDLE}
          gender={profile.gender}
          scale={scale}
          side="back"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
});
