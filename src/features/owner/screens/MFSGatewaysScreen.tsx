import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { OwnerSettingsScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';

type Props = OwnerSettingsScreenProps<'MFSGateways'>;

const GATEWAYS = [
  { id: 'bkash',  name: 'bKash',  phone: '+880 1712 000 000', color: '#E5166D', initials: 'bK' },
  { id: 'nagad',  name: 'Nagad',  phone: '+880 1912 000 000', color: '#F47920', initials: 'Ng' },
  { id: 'upay',   name: 'Upay',   phone: '+880 1512 000 000', color: '#6C3FA0', initials: 'Up' },
];

export default function MFSGatewaysScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader title="MFS Gateways" onBack={() => navigation.goBack()} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: Spacing[5], paddingBottom: insets.bottom + Spacing[10] }}>
        <Text style={styles.sectionChip}>FINANCIAL MANAGEMENT</Text>
        <Text style={styles.headline}>MFS Payout Gateways</Text>
        <View style={styles.accentBar} />

        {/* Gateway cards */}
        {GATEWAYS.map((gw) => (
          <View key={gw.id} style={styles.gatewayCard}>
            <View style={styles.cardLeft}>
              <View style={[styles.gwCircle, { backgroundColor: gw.color }]}>
                <Text style={styles.gwInitials}>{gw.initials}</Text>
              </View>
              <View style={styles.gwInfo}>
                <Text style={styles.gwName}>{gw.name}</Text>
                <Text style={styles.gwSub}>Primary Gateway</Text>
                <View style={styles.gwPhoneBox}>
                  <Text style={styles.gwPhone}>{gw.phone}</Text>
                </View>
              </View>
            </View>
            <View style={styles.gwActions}>
              <TouchableOpacity style={styles.editBtn} activeOpacity={0.8}>
                <Icon name="create-outline" size={16} color={Colors.primary} />
                <Text style={styles.editBtnText}>Edit</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.deleteBtn}
                activeOpacity={0.8}
                onPress={() => Alert.alert('Remove Gateway', `Remove ${gw.name}?`, [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Remove', style: 'destructive' },
                ])}
              >
                <Icon name="trash-outline" size={16} color="#E53E3E" />
              </TouchableOpacity>
            </View>
          </View>
        ))}

        {/* Add Gateway */}
        <TouchableOpacity style={styles.addGatewayCard} activeOpacity={0.8}>
          <View style={styles.addCircle}>
            <Icon name="add" size={24} color={Colors.primary} />
          </View>
          <View style={styles.addInfo}>
            <Text style={styles.addTitle}>Add Gateway</Text>
            <Text style={styles.addSub}>Link a new MFS number for withdrawals</Text>
          </View>
        </TouchableOpacity>

        {/* Secure Payouts info */}
        <View style={styles.secureCard}>
          <View style={styles.secureContent}>
            <Icon name="shield-checkmark" size={28} color="#fff" style={{ marginBottom: Spacing[2] }} />
            <Text style={styles.secureTitle}>Secure Payouts</Text>
            <Text style={styles.secureSub}>
              Funds are automatically processed every Friday. All transfers are encrypted with bank-grade security.
            </Text>
          </View>
          <TouchableOpacity style={styles.viewScheduleBtn} activeOpacity={0.8}>
            <Text style={styles.viewScheduleText}>View Schedule</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  sectionChip: { fontFamily: Typography.Fonts.bodyBold, fontSize: 10, color: Colors.primary, letterSpacing: 1.4, marginBottom: Spacing[2] },
  headline: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['2xl'], color: Colors.textPrimary, letterSpacing: -0.4, marginBottom: Spacing[2] },
  accentBar: { width: 48, height: 3, backgroundColor: Colors.primary, borderRadius: 2, marginBottom: Spacing[5] },

  gatewayCard: { backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], padding: Spacing[4], marginBottom: Spacing[3], flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 12, elevation: 3 },
  cardLeft: { flexDirection: 'row', alignItems: 'flex-start', flex: 1, gap: Spacing[3] },
  gwCircle: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  gwInitials: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.base, color: '#fff' },
  gwInfo: { flex: 1 },
  gwName: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary, marginBottom: 2 },
  gwSub: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, marginBottom: Spacing[2] },
  gwPhoneBox: { backgroundColor: Colors.pageBg, borderRadius: BorderRadius.lg, paddingHorizontal: Spacing[3], paddingVertical: Spacing[1], alignSelf: 'flex-start' },
  gwPhone: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.sm, color: Colors.textSecondary },
  gwActions: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2], marginLeft: Spacing[2] },
  editBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Colors.primaryLight, borderRadius: BorderRadius.lg, paddingHorizontal: Spacing[3], paddingVertical: Spacing[2] },
  editBtnText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.primary },
  deleteBtn: { width: 36, height: 36, borderRadius: BorderRadius.lg, backgroundColor: '#FFF5F5', alignItems: 'center', justifyContent: 'center' },

  addGatewayCard: { backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], padding: Spacing[4], marginBottom: Spacing[4], flexDirection: 'row', alignItems: 'center', gap: Spacing[3], borderWidth: 1.5, borderColor: Colors.primary, borderStyle: 'dashed' },
  addCircle: { width: 48, height: 48, borderRadius: 24, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  addInfo: {},
  addTitle: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.primary, marginBottom: 2 },
  addSub: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary },

  secureCard: { backgroundColor: Colors.primary, borderRadius: BorderRadius['2xl'], padding: Spacing[5] },
  secureContent: { marginBottom: Spacing[4] },
  secureTitle: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.lg, color: '#fff', marginBottom: Spacing[2] },
  secureSub: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: 'rgba(255,255,255,0.8)', lineHeight: 20 },
  viewScheduleBtn: { backgroundColor: '#fff', borderRadius: BorderRadius.xl, paddingVertical: Spacing[3], alignItems: 'center' },
  viewScheduleText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.primary },
});
