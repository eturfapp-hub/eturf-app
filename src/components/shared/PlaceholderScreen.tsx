import React from 'react';
import { View, Text, StyleSheet, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '../../theme/colors';
import { Typography } from '../../theme/typography';
import { Spacing, BorderRadius } from '../../theme/spacing';

interface Props {
  screenName: string;
  description?: string;
  emoji?: string;
}

/**
 * PlaceholderScreen — shown for screens not yet built.
 * Navigation is wired up; swap this out with the real screen component.
 */
export function PlaceholderScreen({ screenName, description, emoji = '🚧' }: Props) {
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.center}>
        <View style={styles.card}>
          <Text style={styles.emoji}>{emoji}</Text>
          <Text style={styles.name}>{screenName}</Text>
          <Text style={styles.tag}>Placeholder</Text>
          {description && <Text style={styles.desc}>{description}</Text>}
        </View>
        <Text style={styles.hint}>Replace {'<PlaceholderScreen>'} in{'\n'}features/ with the real implementation.</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:   { flex: 1, backgroundColor: Colors.backgroundAlt },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing[6] },
  card: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius['2xl'],
    padding: Spacing[8],
    alignItems: 'center',
    width: '100%',
    borderWidth: 2,
    borderColor: Colors.primaryLight,
    borderStyle: 'dashed',
  },
  emoji: { fontSize: 48, marginBottom: Spacing[4] },
  name:  { fontSize: Typography.fontSize.xl, fontWeight: Typography.fontWeight.bold, color: Colors.textPrimary, textAlign: 'center', marginBottom: Spacing[2] },
  tag:   { fontSize: Typography.fontSize.xs, fontWeight: Typography.fontWeight.semiBold, color: Colors.primary, backgroundColor: Colors.primaryLight, paddingHorizontal: Spacing[3], paddingVertical: Spacing[1], borderRadius: BorderRadius.full, marginBottom: Spacing[4] },
  desc:  { fontSize: Typography.fontSize.sm, color: Colors.textSecondary, textAlign: 'center', lineHeight: 20 },
  hint:  { marginTop: Spacing[6], fontSize: Typography.fontSize.xs, color: Colors.textTertiary, textAlign: 'center', lineHeight: 18 },
});
