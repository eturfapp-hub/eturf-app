import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert, Modal, TextInput } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { OwnerSettingsScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { DataService } from '../../../services/data.service';
import { checkMfsNumber } from '../../../utils/inputValidation';
import { errorMessage } from '../../../utils/errors';
import type { PayoutMethod } from '../../../types/models';

type Props = OwnerSettingsScreenProps<'MFSGateways'>;

const GATEWAY_STYLE: Record<string, { color: string; initials: string; label: string }> = {
  bkash: { color: '#E5166D', initials: 'bK', label: 'bKash' },
  nagad: { color: '#F47920', initials: 'Ng', label: 'Nagad' },
  upay:  { color: '#6C3FA0', initials: 'Up', label: 'Upay' },
};
const GATEWAY_TYPES = ['bkash', 'nagad', 'upay'] as const;

export default function MFSGatewaysScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [gateways, setGateways] = useState<PayoutMethod[]>([]);
  const [addOpen, setAddOpen] = useState(false);
  const [newType, setNewType] = useState<typeof GATEWAY_TYPES[number]>('bkash');
  const [newPhone, setNewPhone] = useState('');
  const [saving, setSaving] = useState(false);

  const refresh = () => DataService.getPayoutMethods().then((m: PayoutMethod[]) => setGateways(m.filter((x) => x.type !== 'bank'))).catch((e) => Alert.alert('Could not load your gateways', errorMessage(e, 'Please try again.')));
  useFocusEffect(useCallback(() => { refresh(); }, []));

  const removeGateway = (gw: PayoutMethod) => {
    Alert.alert('Remove Gateway', `Remove ${GATEWAY_STYLE[gw.type]?.label ?? gw.type}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove', style: 'destructive',
        onPress: () => DataService.deleteMfsGateway(gw._id).then(refresh).catch(() => Alert.alert('Could not remove', 'Please try again.')),
      },
    ]);
  };

  const addGateway = () => {
    const phone = checkMfsNumber(newPhone);
    if (!phone.ok) { Alert.alert('Invalid number', phone.error); return; }
    setSaving(true);
    // The server stores wallet numbers in the local 01XXXXXXXXX form.
    DataService.addMfsGateway({ type: newType, mfsPhone: `0${phone.value}` })
      .then(() => { setAddOpen(false); setNewPhone(''); refresh(); })
      .catch(() => Alert.alert('Could not add gateway', 'Please try again.'))
      .finally(() => setSaving(false));
  };

  const viewSchedule = () => {
    DataService.getPayoutSchedule()
      .then((s: { cycle: string; description: string; minimumAmount: number; etaDays: string }) =>
        Alert.alert('Payout Schedule', `${s.cycle} · ${s.description}\nMinimum: ৳${s.minimumAmount}\nArrival: ${s.etaDays}`),
      )
      .catch(() => Alert.alert('Could not load schedule', 'Please try again.'));
  };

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
        {gateways.length === 0 && (
          <Text style={styles.emptyText}>No MFS gateways linked yet.</Text>
        )}
        {gateways.map((gw, idx) => {
          const cfg = GATEWAY_STYLE[gw.type] ?? { color: Colors.primary, initials: '??', label: gw.type };
          const gwKey = gw._id || (gw as any).id || `gw-${idx}`;
          return (
            <View key={gwKey} style={styles.gatewayCard}>
              <View style={styles.cardLeft}>
                <View style={[styles.gwCircle, { backgroundColor: cfg.color }]}>
                  <Text style={styles.gwInitials}>{cfg.initials}</Text>
                </View>
                <View style={styles.gwInfo}>
                  <Text style={styles.gwName}>{cfg.label}</Text>
                  <Text style={styles.gwSub}>{gw.isDefault ? 'Primary Gateway' : 'Gateway'}</Text>
                  <View style={styles.gwPhoneBox}>
                    <Text style={styles.gwPhone}>{gw.mfsPhone}</Text>
                  </View>
                </View>
              </View>
              <View style={styles.gwActions}>
                <TouchableOpacity accessibilityRole="button" accessibilityLabel="Remove this wallet number"
                  style={styles.deleteBtn}
                  activeOpacity={0.8}
                  onPress={() => removeGateway(gw)}
                >
                  <Icon name="trash-outline" size={16} color="#C53030" />
                </TouchableOpacity>
              </View>
            </View>
          );
        })}

        {/* Add Gateway */}
        <TouchableOpacity style={styles.addGatewayCard} activeOpacity={0.8} onPress={() => setAddOpen(true)}>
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
              Funds are processed on your settlement cycle. All transfers are encrypted with bank-grade security.
            </Text>
          </View>
          <TouchableOpacity style={styles.viewScheduleBtn} activeOpacity={0.8} onPress={viewSchedule}>
            <Text style={styles.viewScheduleText}>View Schedule</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Add Gateway modal */}
      <Modal visible={addOpen} transparent animationType="slide" onRequestClose={() => setAddOpen(false)}>
        <View style={styles.modalOverlay}>
          <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setAddOpen(false)} />
          <View style={[styles.modalSheet, { paddingBottom: insets.bottom + Spacing[4] }]}>
            <View style={styles.grabber} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add MFS Gateway</Text>
              <TouchableOpacity onPress={() => setAddOpen(false)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Icon name="close" size={22} color={Colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalFieldLabel}>Gateway</Text>
            <View style={styles.typeRow}>
              {GATEWAY_TYPES.map((t) => (
                <TouchableOpacity key={t} style={[styles.typeChip, newType === t && styles.typeChipSel]} onPress={() => setNewType(t)}>
                  <Text style={[styles.typeChipText, newType === t && styles.typeChipTextSel]}>{GATEWAY_STYLE[t].label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.modalFieldLabel}>Mobile Number</Text>
            <View style={styles.modalFieldBox}>
              <TextInput accessibilityLabel="Mobile wallet number"
                style={styles.modalFieldInput}
                value={newPhone}
                onChangeText={setNewPhone}
                placeholder="01XXXXXXXXX"
                placeholderTextColor={Colors.textTertiary}
                keyboardType="phone-pad"
              />
            </View>

            <TouchableOpacity style={[styles.modalAddBtn, saving && { opacity: 0.6 }]} onPress={addGateway} activeOpacity={0.85} disabled={saving}>
              <Icon name="add-circle" size={20} color="#fff" />
              <Text style={styles.modalAddBtnText}>{saving ? 'Adding…' : 'Add Gateway'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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

  emptyText: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textTertiary, textAlign: 'center', paddingVertical: Spacing[6] },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalBackdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  modalSheet: { backgroundColor: Colors.card, borderTopLeftRadius: BorderRadius['2xl'], borderTopRightRadius: BorderRadius['2xl'], padding: Spacing[5] },
  grabber: { width: 40, height: 4, borderRadius: 2, backgroundColor: Colors.borderLight, alignSelf: 'center', marginBottom: Spacing[4] },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing[5] },
  modalTitle: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.lg, color: Colors.textPrimary },
  modalFieldLabel: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, marginBottom: Spacing[2] },
  typeRow: { flexDirection: 'row', gap: Spacing[2], marginBottom: Spacing[4] },
  typeChip: { flex: 1, borderRadius: BorderRadius.lg, borderWidth: 1, borderColor: Colors.borderLight, paddingVertical: Spacing[3], alignItems: 'center' },
  typeChipSel: { borderColor: Colors.primary, backgroundColor: Colors.primaryLight },
  typeChipText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.textSecondary },
  typeChipTextSel: { color: Colors.primary },
  modalFieldBox: { backgroundColor: Colors.pageBg, borderRadius: BorderRadius.lg, borderWidth: 1, borderColor: Colors.borderLight, paddingHorizontal: Spacing[4], height: 52, justifyContent: 'center', marginBottom: Spacing[5] },
  modalFieldInput: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  modalAddBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing[2], backgroundColor: Colors.primary, borderRadius: BorderRadius.xl, height: 52 },
  modalAddBtnText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: '#fff' },
});
