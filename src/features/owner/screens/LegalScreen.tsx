import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { OwnerSettingsScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { LEGAL_DOCUMENTS } from '../../../constants/legalContent';

type Props = OwnerSettingsScreenProps<'Legal'>;

export default function LegalScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const doc = LEGAL_DOCUMENTS[route.params.doc];

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader title={doc.title} onBack={() => navigation.goBack()} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: Spacing[5], paddingBottom: insets.bottom + Spacing[10] }}>
        <View style={styles.updatedRow}>
          <Icon name="time-outline" size={14} color={Colors.textTertiary} />
          <Text style={styles.updatedText}>Last updated: {doc.lastUpdated}</Text>
        </View>

        {doc.sections.map((s) => (
          <View key={s.heading} style={styles.section}>
            <Text style={styles.heading}>{s.heading}</Text>
            <Text style={styles.body}>{s.body}</Text>
          </View>
        ))}

        <View style={styles.footerCard}>
          <Icon name="mail-outline" size={16} color={Colors.primary} />
          <Text style={styles.footerText}>
            Questions about this document? Reach us at support@eturf.app
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  updatedRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: Spacing[5] },
  updatedText: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.sm, color: Colors.textTertiary },

  section: { marginBottom: Spacing[5] },
  heading: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary, marginBottom: Spacing[2] },
  body: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, lineHeight: 22 },

  footerCard: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing[2],
    backgroundColor: Colors.primaryLight, borderRadius: BorderRadius.xl,
    padding: Spacing[4], marginTop: Spacing[2],
  },
  footerText: { flex: 1, fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.primary },
});
