import React, { useState } from 'react';
import { View, Text, ScrollView, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { OwnerSettingsScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon, IconName } from '../../../components/ui/Icon';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';

type Props = OwnerSettingsScreenProps<'BusinessDetails'>;

function Field({
  label, icon, value, onChange, locked, helper,
}: {
  label: string; icon: IconName; value: string; onChange?: (t: string) => void;
  locked?: boolean; helper?: string;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={[styles.input, locked && styles.inputLocked]}>
        <Icon name={icon} size={18} color={Colors.textTertiary} />
        <TextInput
          value={value}
          onChangeText={onChange}
          editable={!locked}
          style={[styles.inputText, locked && styles.inputTextLocked]}
          placeholderTextColor={Colors.textTertiary}
        />
        {locked && <Icon name="lock-closed" size={16} color={Colors.textTertiary} />}
      </View>
      {helper && <Text style={styles.helper}>{helper}</Text>}
    </View>
  );
}

export default function BusinessDetailsScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [name, setName]       = useState('Dhaka Arena Complex');
  const [type, setType]       = useState('Sports Facility Rental');
  const [address, setAddress] = useState('Plot 12, Block C, Bashundhara R/A, Dhaka');

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader title="Business Details" onBack={() => navigation.goBack()} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: Spacing[5], paddingBottom: Spacing[10] }}>
        {/* Verified banner */}
        <View style={styles.banner}>
          <Icon name="shield-checkmark" size={18} color={Colors.success} />
          <Text style={styles.bannerText}>Business verified on Jun 14, 2026</Text>
        </View>

        <Field label="Business Name" icon="business-outline" value={name} onChange={setName} />
        <Field label="Business Type" icon="briefcase-outline" value={type} onChange={setType} />
        <Field label="Business Address" icon="location-outline" value={address} onChange={setAddress} />
        <Field
          label="Trade License Number" icon="ribbon-outline" value="TRAD/DNCC/054321/2024" locked
          helper="Contact support to update verified registration numbers"
        />
        <Field label="TIN" icon="document-text-outline" value="6743-XXXX-XXXX" locked />
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + Spacing[3] }]}>
        <TouchableOpacity style={styles.saveBtn} activeOpacity={0.85} onPress={() => navigation.goBack()}>
          <Icon name="checkmark-circle" size={20} color={Colors.white} />
          <Text style={styles.saveBtnText}>Save Changes</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  banner: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing[2],
    backgroundColor: Colors.successLight, borderRadius: BorderRadius.xl,
    padding: Spacing[4], marginBottom: Spacing[5],
  },
  bannerText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.success },

  field: { marginBottom: Spacing[4] },
  fieldLabel: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, marginBottom: Spacing[2] },
  input: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing[2],
    backgroundColor: Colors.card, borderRadius: BorderRadius.xl,
    paddingHorizontal: Spacing[4], height: 56,
  },
  inputLocked: { backgroundColor: Colors.sectionBg },
  inputText: { flex: 1, fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  inputTextLocked: { color: Colors.textTertiary },
  helper: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.textTertiary, fontStyle: 'italic', marginTop: Spacing[1] },

  bottomBar: {
    backgroundColor: Colors.card, paddingHorizontal: Spacing[5], paddingTop: Spacing[3],
    shadowColor: Colors.textPrimary, shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.05, shadowRadius: 16, elevation: 8,
  },
  saveBtn: {
    backgroundColor: Colors.primary, borderRadius: BorderRadius['2xl'], height: 56,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing[2],
  },
  saveBtnText: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.base, color: Colors.white },
});
