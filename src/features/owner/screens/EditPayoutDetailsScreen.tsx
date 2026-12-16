import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, TextInput, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { OwnerSettingsScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { DataService } from '../../../services/data.service';
import { checkBankAccountNumber, checkPersonName } from '../../../utils/inputValidation';
import { errorMessage } from '../../../utils/errors';

type Props = OwnerSettingsScreenProps<'EditPayoutDetails'>;

export default function EditPayoutDetailsScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const { methodId } = route.params;
  const [loadFailed, setLoadFailed] = useState(false);
  const [holder, setHolder] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountNum, setAccountNum] = useState('');
  const [branch, setBranch] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    DataService.getPayoutMethods().then((methods: { _id: string; accountHolderName?: string; bankName?: string; accountNumber?: string; branchName?: string }[]) => {
      const m = methods.find((x) => x._id === methodId);
      if (m) {
        setHolder(m.accountHolderName ?? '');
        setBankName(m.bankName ?? '');
        setAccountNum(m.accountNumber ?? '');
        setBranch(m.branchName ?? '');
      }
    }).catch((e) => { setLoadFailed(true); Alert.alert('Could not load your payout details', errorMessage(e, 'Please try again.')); });
  }, [methodId]);

  const save = () => {
    if (loadFailed) { Alert.alert('Details not loaded', 'We could not load your saved details, so saving now could overwrite them. Go back and open this screen again.'); return; }
    const name = checkPersonName(holder, 'Account holder name');
    if (!name.ok) { Alert.alert('Check the account holder', name.error); return; }
    const account = checkBankAccountNumber(accountNum);
    if (!account.ok) { Alert.alert('Check the account number', account.error); return; }
    setSaving(true);
    DataService.updateBankAccount(methodId, {
      accountHolderName: name.value, bankName, accountNumber: account.value, branchName: branch,
    })
      .then(() => navigation.goBack())
      .catch(() => Alert.alert('Could not save changes', 'Please try again.'))
      .finally(() => setSaving(false));
  };

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader title="Bank Account Details" onBack={() => navigation.goBack()} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: Spacing[5], paddingBottom: insets.bottom + Spacing[10] }}>
        <View style={styles.portalBadge}>
          <Text style={styles.portalBadgeText}>FINANCIAL PORTAL</Text>
        </View>
        <Text style={styles.headline}>Bank Account Details</Text>
        <Text style={styles.subtitle}>
          Manage your linked bank account details. Changes take effect on your next payout cycle.
        </Text>

        {/* Form card */}
        <View style={styles.formCard}>
          {/* Account Holder */}
          <View style={styles.fieldWrap}>
            <Text style={styles.fieldLabel}>Account Holder Name</Text>
            <View style={styles.fieldBox}>
              <TextInput accessibilityLabel="Account holder name"
                style={styles.fieldInput}
                value={holder}
                onChangeText={setHolder}
                autoCapitalize="characters"
              />
            </View>
          </View>

          {/* Bank Name */}
          <View style={styles.fieldWrap}>
            <Text style={styles.fieldLabel}>Bank Name</Text>
            <View style={styles.fieldBox}>
              <TextInput accessibilityLabel="Bank name"
                style={[styles.fieldInput, { flex: 1 }]}
                value={bankName}
                onChangeText={setBankName}
                autoCapitalize="characters"
              />
              <Icon name="business-outline" size={18} color={Colors.textTertiary} />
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
                keyboardType="numeric"
              />
            </View>
          </View>

          {/* Branch Name */}
          <View style={[styles.fieldWrap, { marginBottom: 0 }]}>
            <Text style={styles.fieldLabel}>Branch Name</Text>
            <View style={styles.fieldBox}>
              <TextInput accessibilityLabel="Branch name"
                style={styles.fieldInput}
                value={branch}
                onChangeText={setBranch}
                autoCapitalize="characters"
              />
            </View>
          </View>
        </View>

        {/* Security strip */}
        <View style={styles.securityStrip}>
          <View style={styles.securityAccent} />
          <View style={styles.securityContent}>
            <Icon name="shield-checkmark" size={20} color={Colors.primary} />
            <View style={styles.securityTextWrap}>
              <Text style={styles.securityTitle}>Encrypted Vault Storage</Text>
              <Text style={styles.securitySub}>
                Your banking information is stored with AES-256 encryption and is never transmitted in plain text.
              </Text>
            </View>
          </View>
        </View>

        {/* Actions */}
        <TouchableOpacity style={[styles.saveBtn, saving && { opacity: 0.6 }]} activeOpacity={0.85} onPress={save} disabled={saving}>
          <Icon name="checkmark-circle" size={20} color="#fff" />
          <Text style={styles.saveBtnText}>{saving ? 'Saving…' : 'Save Changes'}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => navigation.goBack()} activeOpacity={0.7} style={styles.discardWrap}>
          <Text style={styles.discardLink}>Discard</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  portalBadge: { alignSelf: 'flex-start', backgroundColor: Colors.primaryLight, borderRadius: BorderRadius.full, paddingHorizontal: Spacing[3], paddingVertical: Spacing[1], marginBottom: Spacing[3] },
  portalBadgeText: { fontFamily: Typography.Fonts.bodyBold, fontSize: 10, color: Colors.primary, letterSpacing: 1 },
  headline: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['2xl'], color: Colors.textPrimary, letterSpacing: -0.4, marginBottom: Spacing[2] },
  subtitle: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.base, color: Colors.textSecondary, lineHeight: 22, marginBottom: Spacing[5] },

  formCard: { backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], padding: Spacing[5], marginBottom: Spacing[4], shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 12, elevation: 3 },
  fieldWrap: { marginBottom: Spacing[4] },
  fieldLabel: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, marginBottom: Spacing[2] },
  fieldBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.pageBg, borderRadius: BorderRadius.lg, borderWidth: 1, borderColor: Colors.borderLight, paddingHorizontal: Spacing[4], height: 52 },
  fieldInput: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary, flex: 1 },

  securityStrip: { flexDirection: 'row', backgroundColor: Colors.card, borderRadius: BorderRadius.xl, marginBottom: Spacing[5], overflow: 'hidden', borderWidth: 1, borderColor: Colors.borderLight },
  securityAccent: { width: 4, backgroundColor: Colors.primary },
  securityContent: { flex: 1, flexDirection: 'row', alignItems: 'flex-start', gap: Spacing[3], padding: Spacing[4] },
  securityTextWrap: { flex: 1 },
  securityTitle: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary, marginBottom: 4 },
  securitySub: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, lineHeight: 18 },

  saveBtn: { backgroundColor: Colors.primary, borderRadius: BorderRadius['2xl'], height: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing[2], marginBottom: Spacing[3], shadowColor: Colors.primary, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 16, elevation: 6 },
  saveBtnText: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.base, color: '#fff' },
  discardWrap: { alignItems: 'center' },
  discardLink: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textSecondary, textDecorationLine: 'underline' },
});
