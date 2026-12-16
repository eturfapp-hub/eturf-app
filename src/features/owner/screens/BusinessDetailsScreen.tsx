import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { OwnerSettingsScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon, IconName } from '../../../components/ui/Icon';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { DataService } from '../../../services/data.service';
import { errorMessage } from '../../../utils/errors';

type Props = OwnerSettingsScreenProps<'BusinessDetails'>;

type Application = { status: 'pending' | 'approved' | 'rejected' | 'modifications_requested'; reviewedAt?: string; adminNote?: string };

function Field({
  label, icon, value, onChange, helper,
}: {
  label: string; icon: IconName; value: string; onChange?: (t: string) => void;
  helper?: string;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.input}>
        <Icon name={icon} size={18} color={Colors.textTertiary} />
        <TextInput accessibilityLabel={label}
          value={value}
          onChangeText={onChange}
          style={styles.inputText}
          placeholderTextColor={Colors.textTertiary}
        />
      </View>
      {helper && <Text style={styles.helper}>{helper}</Text>}
    </View>
  );
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function BusinessDetailsScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [loadFailed, setLoadFailed] = useState(false);
  const [name, setName]     = useState('');
  const [license, setLicense] = useState('');
  const [tin, setTin]       = useState('');
  const [application, setApplication] = useState<Application | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    DataService.getMyApplication().then((r: { application: (Application & { businessName?: string; tradeLicenseNumber?: string; taxIdNumber?: string }) | null }) => {
      const app = r.application;
      if (!app) return;
      setApplication(app);
      setName(app.businessName ?? '');
      setLicense(app.tradeLicenseNumber ?? '');
      setTin(app.taxIdNumber ?? '');
    }).catch((e) => { setLoadFailed(true); Alert.alert('Could not load your business details', errorMessage(e, 'Please try again.')); });
  }, []);

  const save = () => {
    if (loadFailed) { Alert.alert('Details not loaded', 'We could not load your saved details, so saving now could overwrite them. Go back and open this screen again.'); return; }
    setSaving(true);
    DataService.submitBusinessDetails({ businessName: name.trim() || undefined, tradeLicenseNumber: license.trim() || undefined, taxIdNumber: tin.trim() || undefined })
      .then(() => navigation.goBack())
      .catch(() => Alert.alert('Could not save changes', 'Please try again.'))
      .finally(() => setSaving(false));
  };

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader title="Business Details" onBack={() => navigation.goBack()} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: Spacing[5], paddingBottom: Spacing[10] }}>
        {application?.status === 'approved' && (
          <View style={styles.banner}>
            <Icon name="shield-checkmark" size={18} color={Colors.success} />
            <Text style={styles.bannerText}>Business verified{application.reviewedAt ? ` on ${fmtDate(application.reviewedAt)}` : ''}</Text>
          </View>
        )}
        {application?.status === 'pending' && (
          <View style={[styles.banner, styles.bannerPending]}>
            <Icon name="time" size={18} color={Colors.warning} />
            <Text style={[styles.bannerText, styles.bannerTextPending]}>Application under review</Text>
          </View>
        )}
        {(application?.status === 'rejected' || application?.status === 'modifications_requested') && (
          <View style={[styles.banner, styles.bannerPending]}>
            <Icon name="alert-circle" size={18} color={Colors.warning} />
            <Text style={[styles.bannerText, styles.bannerTextPending]}>{application.adminNote ?? 'Changes requested — please update your details'}</Text>
          </View>
        )}

        <Field label="Business Name" icon="business-outline" value={name} onChange={setName} />
        <Field label="Trade License Number" icon="ribbon-outline" value={license} onChange={setLicense} />
        <Field label="TIN" icon="document-text-outline" value={tin} onChange={setTin} />
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + Spacing[3] }]}>
        <TouchableOpacity style={[styles.saveBtn, saving && { opacity: 0.6 }]} activeOpacity={0.85} onPress={save} disabled={saving}>
          <Icon name="checkmark-circle" size={20} color={Colors.white} />
          <Text style={styles.saveBtnText}>{saving ? 'Saving…' : 'Save Changes'}</Text>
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
  bannerPending: { backgroundColor: Colors.warningLight },
  bannerTextPending: { color: Colors.warning },

  field: { marginBottom: Spacing[4] },
  fieldLabel: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, marginBottom: Spacing[2] },
  input: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing[2],
    backgroundColor: Colors.card, borderRadius: BorderRadius.xl,
    paddingHorizontal: Spacing[4], height: 56,
  },
  inputText: { flex: 1, fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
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
