import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { OwnerSettingsScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon, IconName } from '../../../components/ui/Icon';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';

type Props = OwnerSettingsScreenProps<'TaxDocuments'>;

interface TaxDoc {
  id: string;
  icon: IconName;
  title: string;
  subtitle: string;
  status: 'verified' | 'generated' | 'pending';
}

const DOCUMENTS: TaxDoc[] = [
  { id: 'tin',      icon: 'document-text-outline', title: 'TIN Certificate',            subtitle: 'TIN: 6743-XXXX-XXXX',        status: 'verified' },
  { id: 'vat',      icon: 'receipt-outline',       title: 'VAT Registration',           subtitle: 'BIN: 0043-XXXX-XXXX',        status: 'verified' },
  { id: 'trade',    icon: 'ribbon-outline',        title: 'Trade License',              subtitle: 'Valid until Jun 30, 2027',   status: 'verified' },
  { id: 'stmt2026', icon: 'stats-chart-outline',   title: 'Earnings Statement — FY 2025-26', subtitle: 'For income tax filing', status: 'generated' },
  { id: 'stmt2025', icon: 'stats-chart-outline',   title: 'Earnings Statement — FY 2024-25', subtitle: 'For income tax filing', status: 'generated' },
];

const STATUS_LABEL: Record<TaxDoc['status'], string> = {
  verified: 'VERIFIED', generated: 'READY', pending: 'PENDING',
};

export default function TaxDocumentsScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();

  const download = (doc: TaxDoc) =>
    Alert.alert('Download', `“${doc.title}” will be emailed to your registered address as a PDF.`);

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader title="Tax Documents" onBack={() => navigation.goBack()} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: Spacing[5], paddingBottom: insets.bottom + Spacing[10] }}>
        <View style={styles.group}>
          {DOCUMENTS.map((doc, i) => (
            <View key={doc.id}>
              {i > 0 && <View style={styles.divider} />}
              <TouchableOpacity style={styles.row} activeOpacity={0.7} onPress={() => download(doc)}>
                <View style={styles.rowIcon}><Icon name={doc.icon} size={19} color={Colors.primary} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle}>{doc.title}</Text>
                  <Text style={styles.rowSub}>{doc.subtitle}</Text>
                </View>
                <View style={[styles.statusPill, doc.status === 'pending' && styles.statusPillPending]}>
                  <Text style={[styles.statusText, doc.status === 'pending' && styles.statusTextPending]}>
                    {STATUS_LABEL[doc.status]}
                  </Text>
                </View>
                <Icon name="download-outline" size={18} color={Colors.textTertiary} />
              </TouchableOpacity>
            </View>
          ))}
        </View>

        <View style={styles.note}>
          <Icon name="information-circle-outline" size={16} color={Colors.textSecondary} />
          <Text style={styles.noteText}>
            Eturf issues an earnings statement after each fiscal year. You are responsible for
            filing your own taxes; these documents are provided to make that easier.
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
    width: 40, height: 40, borderRadius: BorderRadius.lg, backgroundColor: Colors.primaryLight,
    alignItems: 'center', justifyContent: 'center',
  },
  rowTitle: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.textPrimary },
  rowSub: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.textSecondary, marginTop: 1 },
  divider: { height: 1, backgroundColor: Colors.borderLight, marginLeft: Spacing[4] + 40 + Spacing[3] },

  statusPill: { backgroundColor: Colors.successLight, borderRadius: BorderRadius.full, paddingHorizontal: Spacing[2], paddingVertical: 3 },
  statusPillPending: { backgroundColor: Colors.warningLight },
  statusText: { fontFamily: Typography.Fonts.bodyBold, fontSize: 9, color: Colors.success, letterSpacing: 0.6 },
  statusTextPending: { color: Colors.warning },

  note: {
    flexDirection: 'row', alignItems: 'flex-start', gap: Spacing[2],
    backgroundColor: Colors.sectionBg, borderRadius: BorderRadius.xl,
    padding: Spacing[4], marginTop: Spacing[4],
  },
  noteText: { flex: 1, fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.textSecondary, lineHeight: 18 },
});
