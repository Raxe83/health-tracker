import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing, typography } from '@/constants/theme';

type Props = {
  title: string;
  body?: string;
  /** Optionales großes Zeichen (Unicode), ersetzt ein Icon. */
  glyph?: string;
  /** Ein oder zwei Aktionen, die unter dem Text stehen. */
  action?: ReactNode;
};

/**
 * Freundlicher Leerzustand mit großem Zeichen, Titel, kurzem Hinweis und optionaler Aktion.
 * Vereinheitlicht die vielen verstreuten "Noch keine ..."-Texte in der App.
 */
export function EmptyState({ title, body, glyph, action }: Props) {
  return (
    <View style={styles.wrap}>
      {glyph ? (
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
  glyph: {
    width: 56,
    height: 56,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  glyphText: { fontSize: 28 },
  title: { ...typography.h3, color: colors.text, textAlign: 'center' },
  body: { ...typography.caption, color: colors.textMuted, textAlign: 'center' },
  actionRow: { marginTop: spacing.sm, alignSelf: 'stretch' },
});
