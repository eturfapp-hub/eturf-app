import React, { useState } from 'react';
import { checkBankAccountNumber, checkPersonName, checkRoutingNumber } from '../../../utils/inputValidation';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, TextInput, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { OwnerSettingsScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { DataService } from '../../../services/data.service';

type Props = OwnerSettingsScreenProps<'AddBankAccount'>;

const BANKS = ['Standard Chartered Bank', 'Dutch-Bangla Bank', 'BRAC Bank', 'City Bank', 'Other'];

export default function AddBankAccountScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [bankOpen, setBankOpen] = useState(false);
  const [bank, setBank] = useState('');
  const [holder, setHolder] = useState('');
  const [accountNum, setAccountNum] = useState('');
  const [routing, setRouting] = useState('');
  const [saving, setSaving] = useState(false);

  const canSubmit = bank.trim().length > 1 && holder.trim().length > 1 && accountNum.trim().length >= 6;

  const confirm = () => {
    if (!canSubmit) return;
    const name = checkPersonName(holder, 'Account holder name');
    if (!name.ok) { Alert.alert('Check the account holder', name.error); return; }
    const account = checkBankAccountNumber(accountNum);
    if (!account.ok) { Alert.alert('Check the account number', account.error); return; }
    const route = checkRoutingNumber(routing);
    if (!route.ok) { Alert.alert('Check the routing number', route.error); return; }
    setSaving(true);
    DataService.addBankAccount({
      bankName: bank, accountHolderName: name.value, accountNumber: account.value,
      routingNumber: route.value,
    })
      .then(() => navigation.goBack())
      .catch(() => Alert.alert('Could not add account', 'Please check the details and try again.'))
      .finally(() => setSaving(false));
  };

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader title="Add Bank Account" onBack={() => navigation.goBack()} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: Spacing[5], paddingBottom: insets.bottom + Spacing[10] }}>
        <View style={styles.methodBadge}>
          <Text style={styles.methodBadgeText}>PAYOUT METHOD</Text>
        </View>
        <Text style={styles.headline}>Add Bank Account</Text>
        <Text style={styles.subtitle}>
          Connect your financial institution to receive automated payouts from your turf bookings.
        </Text>

        {/* Info banner */}
        <View style={styles.infoBanner}>
          <Icon name="flash" size={18} color="#fff" />
          <View>
            <Text style={styles.infoBannerTitle}>Fast & Secure</Text>
            <Text style={styles.infoBannerSub}>Payouts reach your account in 1–3 days.</Text>
          </View>
        </View>

        {/* Bank picker */}
        <View style={styles.fieldWrap}>
          <Text style={styles.fieldLabel}>Select Bank</Text>
          <TouchableOpacity style={styles.bankPicker} onPress={() => setBankOpen(!bankOpen)} activeOpacity={0.8}>
            <Text style={[styles.bankPickerText, !bank && styles.bankPickerPlaceholder]}>
              {bank || 'Choose your bank'}
            </Text>
            <Icon name={bankOpen ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.textTertiary} />
          </TouchableOpacity>
          {bankOpen && (
            <View style={styles.bankDropdown}>
              {BANKS.map((b) => (
                <TouchableOpacity
                  key={b}
                  style={styles.bankOption}
                  onPress={() => { setBank(b); setBankOpen(false); }}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.bankOptionText, bank === b && styles.bankOptionSelected]}>{b}</Text>
                  {bank === b && <Icon name="checkmark" size={16} color={Colors.primary} />}
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* Account Holder */}
        <View style={styles.fieldWrap}>
          <Text style={styles.fieldLabel}>Account Holder Name</Text>
          <View style={styles.fieldBox}>
            <TextInput accessibilityLabel="Account holder name"
              style={styles.fieldInput}
              value={holder}
              onChangeText={setHolder}
              placeholder="Full legal name"
              placeholderTextColor={Colors.textTertiary}
            />
          </View>
        </View>

        {/* Account Number */}
        <View style={styles.fieldWrap}>
          <Text style={styles.fieldLabel}>Account Number</Text>
          <View style={styles.fieldBox}>
            <TextInput accessibilityLabel="Account number"
              style={styles.fieldInput}
              value={accountNum}
              onChangeText={setAccountNum}
              placeholder="Enter account number"
              placeholderTextColor={Colors.textTertiary}
              secureTextEntry
              keyboardType="numeric"
            />
          </View>
        </View>

        {/* Routing Number */}
        <View style={styles.fieldWrap}>
          <Text style={styles.fieldLabel}>Routing Number</Text>
          <View style={styles.fieldBox}>
            <TextInput accessibilityLabel="Routing number"
              style={styles.fieldInput}
              value={routing}
              onChangeText={setRouting}
              placeholder="9 digit routing number"
              placeholderTextColor={Colors.textTertiary}
              keyboardType="numeric"
              maxLength={9}
            />
          </View>
        </View>

        {/* Security disclaimer */}
        <View style={styles.securityBox}>
          <Icon name="shield-checkmark-outline" size={18} color={Colors.textTertiary} />
          <Text style={styles.securityText}>
            Your bank details are encrypted with AES-256 and never shared with third parties.
          </Text>
        </View>

        <TouchableOpacity style={[styles.confirmBtn, (!canSubmit || saving) && { opacity: 0.6 }]} activeOpacity={0.85} onPress={confirm} disabled={!canSubmit || saving}>
          <Text style={styles.confirmBtnText}>{saving ? 'Saving…' : 'Confirm Account →'}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => navigation.goBack()} activeOpacity={0.7} style={styles.cancelWrap}>
          <Text style={styles.cancelLink}>Cancel and return to wallet</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  methodBadge: { alignSelf: 'flex-start', backgroundColor: Colors.primaryLight, borderRadius: BorderRadius.full, paddingHorizontal: Spacing[3], paddingVertical: Spacing[1], marginBottom: Spacing[3] },
  methodBadgeText: { fontFamily: Typography.Fonts.bodyBold, fontSize: 10, color: Colors.primary, letterSpacing: 1 },
  headline: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['2xl'], color: Colors.textPrimary, letterSpacing: -0.4, marginBottom: Spacing[2] },
  subtitle: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.base, color: Colors.textSecondary, lineHeight: 22, marginBottom: Spacing[5] },

  infoBanner: { flexDirection: 'row', alignItems: 'center', gap: Spacing[3], backgroundColor: Colors.primary, borderRadius: BorderRadius.xl, padding: Spacing[4], marginBottom: Spacing[5] },
  infoBannerTitle: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: '#fff' },
  infoBannerSub: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: 'rgba(255,255,255,0.8)', marginTop: 1 },

  fieldWrap: { marginBottom: Spacing[4] },
  fieldLabel: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, marginBottom: Spacing[2] },
  fieldBox: { backgroundColor: Colors.card, borderRadius: BorderRadius.xl, borderWidth: 1, borderColor: Colors.borderLight, paddingHorizontal: Spacing[4], height: 52, justifyContent: 'center' },
  fieldInput: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.base, color: Colors.textPrimary },

  bankPicker: { backgroundColor: Colors.card, borderRadius: BorderRadius.xl, borderWidth: 1, borderColor: Colors.borderLight, paddingHorizontal: Spacing[4], height: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bankPickerText: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  bankPickerPlaceholder: { color: Colors.textTertiary },
  bankDropdown: { marginTop: Spacing[1], backgroundColor: Colors.card, borderRadius: BorderRadius.xl, borderWidth: 1, borderColor: Colors.borderLight, overflow: 'hidden' },
  bankOption: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing[4], paddingVertical: Spacing[3], borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  bankOptionText: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  bankOptionSelected: { color: Colors.primary, fontFamily: Typography.Fonts.bodySemiBold },

  securityBox: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing[3], backgroundColor: Colors.card, borderRadius: BorderRadius.xl, padding: Spacing[4], marginBottom: Spacing[5], borderWidth: 1, borderColor: Colors.borderLight },
  securityText: { flex: 1, fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, lineHeight: 20 },

  confirmBtn: { backgroundColor: Colors.primary, borderRadius: BorderRadius['2xl'], height: 56, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing[3], shadowColor: Colors.primary, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 16, elevation: 6 },
  confirmBtnText: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.base, color: '#fff' },
  cancelWrap: { alignItems: 'center' },
  cancelLink: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.textTertiary, textDecorationLine: 'underline' },
});
