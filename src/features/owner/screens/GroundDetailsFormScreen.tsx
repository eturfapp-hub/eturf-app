import React, { useState } from 'react';
import { View, Text, TextInput, ScrollView, StyleSheet, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { PlayerProfileScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { Button } from '../../../components/ui/Button';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { SectionLabel } from '../../../components/ui/SectionLabel';
import { DataService } from '../../../services/data.service';

type Props = PlayerProfileScreenProps<'OwnerGroundDetails'>;

export default function GroundDetailsFormScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('');
  const [turfType, setTurfType] = useState('');
  const [length, setLength] = useState('');
  const [width, setWidth] = useState('');
  const [address, setAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const canSubmit = name.trim().length >= 2 && turfType.trim().length >= 2
    && length.trim().length > 0 && width.trim().length > 0 && address.trim().length >= 5;

  const submit = () => {
    if (!canSubmit) return;
    setSubmitting(true);
    DataService.submitGround({
      groundName: name.trim(),
      turfType: turfType.trim(),
      dimensions: `${length.trim()}m x ${width.trim()}m`,
      address: address.trim(),
      landmarks: landmark.trim() || undefined,
    })
      .then(() => {
        Alert.alert(
          'Application Submitted',
          'Your ground details have been sent for review. We\'ll notify you once your application is approved.',
          [{ text: 'OK', onPress: () => navigation.popToTop() }],
        );
      })
      .catch(() => Alert.alert('Could not submit', 'Please check your details and try again.'))
      .finally(() => setSubmitting(false));
  };

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader onBack={() => navigation.goBack()} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: Spacing[5], paddingBottom: Spacing[10] }}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.step}>STEP 2 OF 2</Text>
            <Text style={styles.title}>Ground Details</Text>
          </View>
          <Text style={styles.pct}>100%</Text>
        </View>
        <View style={styles.progressBars}>
          <View style={[styles.bar, styles.barActive]} />
          <View style={[styles.bar, styles.barActive]} />
        </View>

        {/* Form card */}
        <View style={styles.card}>
          <Text style={styles.intro}>Tell us about the turf you want to list. Accurate dimensions and type help players find the right match.</Text>

          <View style={styles.fieldGroup}>
            <SectionLabel style={styles.fieldLabel}>Ground Name</SectionLabel>
            <TextInput accessibilityLabel="Ground name" value={name} onChangeText={setName} placeholder="e.g. Anfield Community Pitch" placeholderTextColor={Colors.textTertiary} style={styles.input} />
          </View>

          <View style={styles.fieldGroup}>
            <SectionLabel style={styles.fieldLabel}>Turf Type</SectionLabel>
            <TextInput accessibilityLabel="Turf type" value={turfType} onChangeText={setTurfType} placeholder="e.g. 5-a-side artificial turf" placeholderTextColor={Colors.textTertiary} style={styles.input} />
          </View>

          <View style={styles.fieldGroup}>
            <SectionLabel style={styles.fieldLabel}>Dimensions</SectionLabel>
            <View style={styles.dimensionsRow}>
              <TextInput accessibilityLabel="Length in metres"
                value={length}
                onChangeText={setLength}
                placeholder="Length, e.g. 40"
                placeholderTextColor={Colors.textTertiary}
                keyboardType="numeric"
                style={[styles.input, styles.dimensionsInput]}
              />
              <Text style={styles.dimensionsX}>×</Text>
              <TextInput accessibilityLabel="Width in metres"
                value={width}
                onChangeText={setWidth}
                placeholder="Width, e.g. 20"
                placeholderTextColor={Colors.textTertiary}
                keyboardType="numeric"
                style={[styles.input, styles.dimensionsInput]}
              />
              <Text style={styles.dimensionsUnit}>m</Text>
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <SectionLabel style={styles.fieldLabel}>Full Address</SectionLabel>
            <TextInput accessibilityLabel="Address" value={address} onChangeText={setAddress} placeholder="Enter complete address..." placeholderTextColor={Colors.textTertiary} multiline style={[styles.input, styles.textarea]} />
          </View>

          <View style={styles.fieldGroup}>
            <SectionLabel style={styles.fieldLabel}>Nearby Landmarks</SectionLabel>
            <TextInput accessibilityLabel="Landmark" value={landmark} onChangeText={setLandmark} placeholder="e.g. Opposite Central Station" placeholderTextColor={Colors.textTertiary} style={styles.input} />
          </View>
        </View>

        {/* Info cards */}
        <View style={[styles.infoCard, { backgroundColor: '#B97A8E' }]}>
          <Icon name="image-outline" size={26} color="rgba(255,255,255,0.85)" style={{ marginBottom: Spacing[2] }} />
          <Text style={styles.infoTitle}>Elite Surface Quality</Text>
          <Text style={styles.infoSub}>Verified 4G installations only</Text>
        </View>
        <View style={[styles.infoCard, { backgroundColor: Colors.primary }]}>
          <Text style={styles.infoTitle}>Quick Approval</Text>
          <Text style={styles.infoSub}>Verification typically takes less than 24 hours.</Text>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing[2] }]}>
        <Button
          label={submitting ? 'Submitting…' : 'Submit for Verification'}
          size="lg"
          rightIcon={<Icon name="paper-plane-outline" size={18} color={Colors.white} />}
          onPress={submit}
          disabled={!canSubmit || submitting}
          loading={submitting}
        />
        <Text style={styles.terms}>
          By submitting, you agree to our <Text style={styles.termsLink}>Merchant Terms of Service</Text> and quality guidelines.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  headerRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  step: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.xs, color: Colors.textTertiary, letterSpacing: 1.2, marginBottom: 2, marginTop: 2 },
  title: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['2xl'], color: Colors.primary, letterSpacing: -0.6, marginTop: 2 },
  pct: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.lg, color: Colors.primary },
  progressBars: { flexDirection: 'row', gap: Spacing[2], marginTop: Spacing[3], marginBottom: Spacing[5] },
  bar: { flex: 1, height: 6, borderRadius: 3, backgroundColor: Colors.interactive },
  barActive: { backgroundColor: Colors.primary },

  card: { backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], padding: Spacing[5], marginBottom: Spacing[5] },
  intro: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.base, color: Colors.textSecondary, lineHeight: 22, marginBottom: Spacing[5] },
  fieldGroup: { marginBottom: Spacing[4] },
  fieldLabel: { marginBottom: Spacing[2], color: Colors.textSecondary },
  input: { backgroundColor: Colors.sectionBg, borderRadius: BorderRadius.lg, paddingHorizontal: Spacing[4], height: 52, fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  textarea: { height: 90, paddingTop: Spacing[3], textAlignVertical: 'top' },
  dimensionsRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2] },
  dimensionsInput: { flex: 1 },
  dimensionsX: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.base, color: Colors.textTertiary },
  dimensionsUnit: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textSecondary },
  select: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: Colors.sectionBg, borderRadius: BorderRadius.lg, paddingHorizontal: Spacing[4], height: 52 },
  selectPlaceholder: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.base, color: Colors.textTertiary },

  infoCard: { borderRadius: BorderRadius['2xl'], padding: Spacing[5], marginBottom: Spacing[3] },
  infoTitle: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.lg, color: Colors.white },
  infoSub: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: 'rgba(255,255,255,0.85)', marginTop: 2 },

  footer: { backgroundColor: Colors.card, paddingHorizontal: Spacing[5], paddingTop: Spacing[3], shadowColor: Colors.textPrimary, shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.05, shadowRadius: 16, elevation: 8 },
  terms: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.textTertiary, textAlign: 'center', marginTop: Spacing[3], lineHeight: 16 },
  termsLink: { fontFamily: Typography.Fonts.bodyBold, color: Colors.primary, textDecorationLine: 'underline' },
});
