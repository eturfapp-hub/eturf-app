import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { PlayerProfileScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon, IconName } from '../../../components/ui/Icon';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { LEGAL_DOCUMENTS, LegalDoc } from '../../../constants/legalContent';

type Props = PlayerProfileScreenProps<'LegalDocuments'>;

const DOCS: { doc: LegalDoc; icon: IconName; blurb: string }[] = [
  { doc: 'privacy', icon: 'eye-outline',      blurb: 'What we collect and how your data is used' },
  { doc: 'terms',   icon: 'document-outline', blurb: 'Bookings, cancellations, refunds and conduct' },
];

export default function LegalDocumentsScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader title="Legal & Documents" onBack={() => navigation.goBack()} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: Spacing[5], paddingBottom: insets.bottom + Spacing[10] }}>
        <View style={styles.group}>
          {DOCS.map(({ doc, icon, blurb }, i) => {
            const meta = LEGAL_DOCUMENTS[doc];
            return (
              <View key={doc}>
                {i > 0 && <View style={styles.divider} />}
                <TouchableOpacity
                  style={styles.row}
                  activeOpacity={0.7}
                  onPress={() => navigation.navigate('Legal', { doc })}
                >
                  <View style={styles.rowIcon}><Icon name={icon} size={19} color={Colors.primary} /></View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rowTitle}>{meta.title}</Text>
                    <Text style={styles.rowSub}>{blurb}</Text>
                    <Text style={styles.rowUpdated}>Last updated: {meta.lastUpdated}</Text>
                  </View>
                  <Icon name="chevron-forward" size={18} color={Colors.textTertiary} />
                </TouchableOpacity>
              </View>
            );
          })}
        </View>

        <View style={styles.note}>
          <Icon name="information-circle-outline" size={16} color={Colors.textSecondary} />
          <Text style={styles.noteText}>
            We announce material changes to these documents in the app before they take effect.
            For questions, reach us via Support.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  group: { backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing[3], padding: Spacing[4] },
  rowIcon: {
    width: 42, height: 42, borderRadius: BorderRadius.lg, backgroundColor: Colors.primaryLight,
    alignItems: 'center', justifyContent: 'center',
  },
  rowTitle: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  rowSub: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, marginTop: 1 },
  rowUpdated: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.textTertiary, marginTop: 3 },
  divider: { height: 1, backgroundColor: Colors.borderLight, marginLeft: Spacing[4] + 42 + Spacing[3] },

  note: {
    flexDirection: 'row', alignItems: 'flex-start', gap: Spacing[2],
    backgroundColor: Colors.sectionBg, borderRadius: BorderRadius.xl,
    padding: Spacing[4], marginTop: Spacing[4],
  },
  noteText: { flex: 1, fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.textSecondary, lineHeight: 18 },
});
