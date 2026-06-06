import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../theme/colors';
import { Typography } from '../../theme/typography';
import { BorderRadius, Spacing } from '../../theme/spacing';
import { Icon, IconName } from '../ui/Icon';

interface Props { title: string; icon?: IconName; note?: string; }

/** Branded placeholder for screens whose UI ships in a later phase. */
export function ComingSoonScreen({ title, icon = 'construct-outline', note }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.center}>
        <View style={styles.iconCircle}><Icon name={icon} size={34} color={Colors.primary} /></View>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.note}>{note ?? 'This screen is coming soon.'}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing[6] },
  iconCircle: { width: 88, height: 88, borderRadius: BorderRadius['2xl'], backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing[4] },
  title: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['2xl'], color: Colors.textPrimary, letterSpacing: -0.4 },
  note: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.base, color: Colors.textSecondary, textAlign: 'center', marginTop: Spacing[2] },
});
