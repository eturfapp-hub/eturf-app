import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { OwnerSettingsScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { DataService } from '../../../services/data.service';
import type { PayoutMethod } from '../../../types/models';

type Props = OwnerSettingsScreenProps<'PayoutMethods'>;

function maskAccount(num?: string) {
  if (!num) return '';
  const last4 = num.slice(-4);
  return `•••• •••• •••• ${last4}`;
}

export default function PayoutMethodsScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [methods, setMethods] = useState<PayoutMethod[]>([]);

  useFocusEffect(
    useCallback(() => {
      DataService.getPayoutMethods().then(setMethods).catch(() => {});
    }, []),
  );

  const active = methods.find((m) => m.isDefault) ?? methods.find((m) => m.type === 'bank');

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader title="Payout Methods" onBack={() => navigation.goBack()} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: Spacing[5], paddingBottom: insets.bottom + Spacing[10] }}>
        {/* Intro */}
        <Text style={styles.sectionChip}>REVENUE MANAGEMENT</Text>
        <Text style={styles.headline}>
          Manage your{' '}
          <Text style={{ color: Colors.primary }}>earnings</Text>
          {' '}flow.
        </Text>

        {/* Active destination */}
        <Text style={styles.subSectionTitle}>Active Payout Destination</Text>
        {active ? (
          <View style={styles.bankCard}>
            <View style={styles.bankCardTop}>
              <View style={styles.bankIconBox}>
                <Icon name="business" size={20} color="#fff" />
              </View>
              <View style={[styles.verifiedPill, active.verificationStatus !== 'verified' && styles.pendingPill]}>
                <Icon name={active.verificationStatus === 'verified' ? 'checkmark-circle' : 'time'} size={12} color={active.verificationStatus === 'verified' ? Colors.primary : '#DD6B20'} />
                <Text style={[styles.verifiedText, active.verificationStatus !== 'verified' && { color: '#DD6B20' }]}>{active.verificationStatus.toUpperCase()}</Text>
              </View>
            </View>
            <Text style={styles.bankName}>{active.bankName ?? active.type.toUpperCase()}</Text>
            <Text style={styles.bankNumber}>{maskAccount(active.accountNumber)}</Text>
            <View style={styles.bankDivider} />
            <View style={styles.bankBottom}>
              <Text style={styles.settlementText}>Settlement Cycle: {active.settlementCycle}</Text>
              <TouchableOpacity onPress={() => navigation.navigate('EditPayoutDetails', { methodId: active._id })} activeOpacity={0.7}>
                <Text style={styles.editLink}>Edit Details</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={styles.emptyBankCard}>
            <Icon name="business-outline" size={22} color={Colors.textTertiary} />
            <Text style={styles.emptyText}>No bank account added yet.</Text>
          </View>
        )}

        {/* Available channels */}
        <Text style={styles.subSectionTitle}>Available Channels</Text>
        <View style={styles.channelsCard}>
          <TouchableOpacity
            style={styles.channelRow}
            activeOpacity={0.7}
            onPress={() => navigation.navigate('MFSGateways')}
          >
            <View style={styles.channelIcon}>
              <Icon name="phone-portrait-outline" size={18} color={Colors.textSecondary} />
            </View>
            <View style={styles.channelInfo}>
              <Text style={styles.channelLabel}>Mobile Financial Services</Text>
              <Text style={styles.channelSub}>bKash, Nagad, Upay</Text>
            </View>
            <Icon name="chevron-forward" size={18} color={Colors.textTertiary} />
          </TouchableOpacity>
          <View style={styles.channelDivider} />
          <TouchableOpacity
            style={[styles.channelRow, styles.channelRowDashed]}
            activeOpacity={0.7}
            onPress={() => navigation.navigate('AddBankAccount')}
          >
            <View style={[styles.channelIcon, styles.channelIconGreen]}>
              <Icon name="add" size={20} color={Colors.primary} />
            </View>
            <View style={styles.channelInfo}>
              <Text style={[styles.channelLabel, { color: Colors.primary }]}>Add New Bank Account</Text>
              <Text style={styles.channelSub}>Connect a new financial institution</Text>
            </View>
            <Icon name="arrow-forward" size={18} color={Colors.primary} />
          </TouchableOpacity>
        </View>

        {/* Info */}
        <View style={styles.infoBox}>
          <Icon name="information-circle-outline" size={18} color={Colors.textTertiary} />
          <Text style={styles.infoText}>
            Payouts are processed automatically within 24–48 hours of booking completion. Contact support for expedited requests.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  sectionChip: { fontFamily: Typography.Fonts.bodyBold, fontSize: 10, color: Colors.primary, letterSpacing: 1.4, marginBottom: Spacing[2] },
  headline: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['2xl'], color: Colors.textPrimary, letterSpacing: -0.4, marginBottom: Spacing[5] },

  subSectionTitle: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary, marginBottom: Spacing[3] },

  bankCard: { backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], padding: Spacing[5], marginBottom: Spacing[5], shadowColor: '#000', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.08, shadowRadius: 16, elevation: 5 },
  bankCardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing[4] },
  bankIconBox: { width: 48, height: 48, borderRadius: BorderRadius.xl, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  verifiedPill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Colors.primaryLight, borderRadius: BorderRadius.full, paddingHorizontal: Spacing[3], paddingVertical: Spacing[1] },
  verifiedText: { fontFamily: Typography.Fonts.bodyBold, fontSize: 10, color: Colors.primary, letterSpacing: 0.5 },
  pendingPill: { backgroundColor: '#FFF7ED' },
  emptyBankCard: { alignItems: 'center', gap: Spacing[2], backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], padding: Spacing[6], marginBottom: Spacing[5], borderWidth: 1, borderColor: Colors.borderLight },
  emptyText: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textTertiary },
  bankName: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.xl, color: Colors.textPrimary, letterSpacing: -0.3, marginBottom: Spacing[2] },
  bankNumber: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.base, color: Colors.textSecondary, letterSpacing: 2, marginBottom: Spacing[4] },
  bankDivider: { height: 1, backgroundColor: Colors.borderLight, marginBottom: Spacing[3] },
  bankBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  settlementText: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.sm, color: Colors.textSecondary },
  editLink: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.primary },

  channelsCard: { backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], marginBottom: Spacing[4], shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 8, elevation: 1, overflow: 'hidden' },
  channelRow: { flexDirection: 'row', alignItems: 'center', padding: Spacing[4] },
  channelRowDashed: { borderTopWidth: 0 },
  channelIcon: { width: 40, height: 40, borderRadius: BorderRadius.xl, backgroundColor: Colors.pageBg, alignItems: 'center', justifyContent: 'center', marginRight: Spacing[3] },
  channelIconGreen: { backgroundColor: Colors.primaryLight, borderWidth: 1.5, borderColor: Colors.primary, borderStyle: 'dashed' },
  channelInfo: { flex: 1 },
  channelLabel: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary, marginBottom: 2 },
  channelSub: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary },
  channelDivider: { height: 1, backgroundColor: Colors.borderLight, marginLeft: Spacing[4] + 40 + Spacing[3] },

  infoBox: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing[3], backgroundColor: Colors.card, borderRadius: BorderRadius.xl, padding: Spacing[4], borderWidth: 1, borderColor: Colors.borderLight },
  infoText: { flex: 1, fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, lineHeight: 20 },
});
