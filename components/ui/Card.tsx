import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, elevation, radius, spacing, typography } from '@/constants/theme';

type CardProps = {
  children: ReactNode;
  /** Hebt die Karte als Fokus hervor: dezent getönter Hintergrund, stärkerer Rahmen, leichter Schatten. */
  hero?: boolean;
  /** Kompakterer Innenabstand für Listenzeilen und dichte Stapel. */
  dense?: boolean;
};

export function Card({ children, hero, dense }: CardProps) {
  return <View style={[styles.card, dense && styles.dense, hero && styles.hero]}>{children}</View>;
}

/** Kleine Großbuchstaben-Beschriftung über einer Sektion. Für kurze, beschreibende Überschriften. */
export function SectionTitle({ children }: { children: string }) {
  return <Text style={styles.sectionTitle}>{children}</Text>;
}

type HeaderProps = {
  title: string;
  /** Kleine Zusatzzeile unter dem Titel. */
  sub?: string;
  /** Rechts stehende Aktion, z. B. ein tertiärer Button oder ein Zähler. */
  action?: ReactNode;
  /** Tippen auf die ganze Zeile öffnet in der Regel die zugehörige Übersicht. */
  onPress?: () => void;
};

/** Titelzeile mit kräftigerem Titel und optionaler Aktion rechts. Ersetzt handgebaute Köpfe in vielen Karten. */
export function CardHeader({ title, sub, action, onPress }: HeaderProps) {
  const content = (
    <View style={styles.header}>
      <View style={styles.headerText}>
        <Text style={styles.headerTitle}>{title}</Text>
        {sub ? <Text style={styles.headerSub}>{sub}</Text> : null}
      </View>
      {action ? <View style={styles.headerAction}>{action}</View> : null}
    </View>
  );
  if (!onPress) return content;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => pressed && styles.pressed}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
  },
  dense: { padding: spacing.md, gap: spacing.sm },
  hero: {
    backgroundColor: colors.surfaceTint,
    borderColor: colors.borderStrong,
    ...elevation.low,
  },
  sectionTitle: {
    ...typography.overline,
    color: colors.textMuted,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  headerText: { flex: 1, gap: 2 },
  headerTitle: { ...typography.h3, color: colors.text },
  headerSub: { ...typography.caption, color: colors.textMuted },
  headerAction: { flexShrink: 0 },
  pressed: { opacity: 0.8 },
});
