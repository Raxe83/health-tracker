import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing, typography } from '@/constants/theme';

type Props = {
  title: string;
  body?: string;
  /** Symbol in der Akzentfarbe auf getöntem Grund. Bevorzugt gegenüber glyph. */
  icon?: SymbolViewProps['name'];
  /** Optionales großes Zeichen (Unicode), nur wenn es kein passendes Symbol gibt. */
  glyph?: string;
  /** Kleiner Abstand, für Leerzustände innerhalb einer Karte mit anderem Inhalt. */
  compact?: boolean;
  /** Ein oder zwei Aktionen, die unter dem Text stehen. */
  action?: ReactNode;
};

/**
 * Freundlicher Leerzustand mit großem Zeichen, Titel, kurzem Hinweis und optionaler Aktion.
 * Vereinheitlicht die vielen verstreuten "Noch keine ..."-Texte in der App.
 */
export function EmptyState({ title, body, icon, glyph, compact, action }: Props) {
  return (
    <View style={[styles.wrap, compact && styles.compact]}>
      {icon ? (
        <View style={styles.glyph}>
          <SymbolView name={icon} size={28} tintColor={colors.accent} />
        </View>
      ) : glyph ? (
        <View style={styles.glyph}>
          <Text style={styles.glyphText}>{glyph}</Text>
        </View>
      ) : null}
      <Text style={styles.title}>{title}</Text>
      {body ? <Text style={styles.body}>{body}</Text> : null}
      {action ? <View style={styles.actionRow}>{action}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: spacing.sm, padding: spacing.lg },
  compact: { padding: spacing.sm },
  glyph: {
    width: 56,
    height: 56,
    borderRadius: radius.lg,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  glyphText: { fontSize: 28 },
  title: { ...typography.h3, color: colors.text, textAlign: 'center' },
  body: { ...typography.caption, color: colors.textMuted, textAlign: 'center' },
  actionRow: { marginTop: spacing.sm, alignSelf: 'stretch' },
});
