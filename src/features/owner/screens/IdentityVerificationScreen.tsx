import React, { useState } from 'react';
import { View, Text, TextInput, ScrollView, TouchableOpacity, StyleSheet, Image, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import type { PlayerProfileScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon, IconName } from '../../../components/ui/Icon';
import { Button } from '../../../components/ui/Button';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { DataService } from '../../../services/data.service';
import { checkNid, checkPersonName } from '../../../utils/inputValidation';

type Props = PlayerProfileScreenProps<'OwnerVerifyIdentity'>;

function Upload({ icon, title, hint, photoUri, onPress }: { icon: IconName; title: string; hint: string; photoUri?: string; onPress: () => void }) {
  return (
    <TouchableOpacity activeOpacity={0.7} style={styles.upload} onPress={onPress}>
      {photoUri ? (
        <Image source={{ uri: photoUri }} style={styles.uploadPreview} />
      ) : (
        <View style={styles.uploadIcon}><Icon name={icon} size={22} color={Colors.primary} /></View>
      )}
      <Text style={styles.uploadTitle}>{photoUri ? `${title} — captured` : title}</Text>
      <Text style={styles.uploadHint}>{photoUri ? 'Tap to retake' : hint}</Text>
    </TouchableOpacity>
  );
}

export default function IdentityVerificationScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('');
  const [nid, setNid] = useState('');
  const [frontUri, setFrontUri] = useState<string | undefined>();
  const [backUri, setBackUri] = useState<string | undefined>();
  const [submitting, setSubmitting] = useState(false);

  const pickPhoto = async (side: 'front' | 'back') => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Allow photo access in Settings to upload your NID.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, quality: 0.8 });
    if (result.canceled) return;
    const uri = result.assets[0].uri;
    if (side === 'front') setFrontUri(uri); else setBackUri(uri);
  };

  const canSubmit = name.trim().length >= 2 && nid.trim().length >= 10 && !!frontUri && !!backUri;

  const submit = () => {
    if (!canSubmit) return;
    const person = checkPersonName(name, 'Name');
    if (!person.ok) { Alert.alert('Check your name', person.error); return; }
    const nidNumber = checkNid(nid);
    if (!nidNumber.ok) { Alert.alert('Check your NID number', nidNumber.error); return; }
    setSubmitting(true);
    DataService.submitIdentity(person.value, nidNumber.value, [frontUri!, backUri!])
      .then(() => navigation.navigate('OwnerGroundDetails'))
      .catch((err: any) => Alert.alert('Could not submit', err?.message ?? 'Please check your details and try again.'))
      .finally(() => setSubmitting(false));
  };

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader onBack={() => navigation.goBack()} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: Spacing[5], paddingBottom: Spacing[10] }}>
        {/* Progress */}
        <View style={styles.progressRow}>
          <View style={styles.progressBars}>
            <View style={[styles.bar, styles.barActive]} />
            <View style={styles.bar} />
          </View>
          <Text style={styles.step}>STEP 1 OF 2</Text>
        </View>

        <Text style={styles.title}>Identity Verification</Text>
        <Text style={styles.subtitle}>
          Verify your NID to start listing your turf. This helps us maintain a secure marketplace for all football enthusiasts.
        </Text>

        <Text style={styles.label}>Full Name (as on NID)</Text>
        <TextInput accessibilityLabel="Full name as on your ID" value={name} onChangeText={setName} placeholder="Johnathan Doe" placeholderTextColor={Colors.textTertiary} style={styles.input} />

        <Text style={styles.label}>NID Number</Text>
        <TextInput accessibilityLabel="National ID number" value={nid} onChangeText={setNid} placeholder="8273 XXXX XXXX" placeholderTextColor={Colors.textTertiary} keyboardType="number-pad" style={styles.input} />

        <Text style={[styles.label, { marginTop: Spacing[6] }]}>Document Uploads</Text>
        <View style={{ gap: Spacing[3] }}>
          <Upload icon="camera" title="NID Front Side" hint="Tap to capture or upload" photoUri={frontUri} onPress={() => pickPhoto('front')} />
          <Upload icon="document-attach-outline" title="NID Back Side" hint="JPG, PNG up to 5MB" photoUri={backUri} onPress={() => pickPhoto('back')} />
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing[3] }]}>
        <Button label={submitting ? 'Submitting…' : 'Next Step'} size="lg" onPress={submit} disabled={!canSubmit || submitting} loading={submitting} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  progressRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing[5] },
  progressBars: { flexDirection: 'row', gap: Spacing[2], flex: 1, marginRight: Spacing[4] },
  bar: { flex: 1, height: 6, borderRadius: 3, backgroundColor: Colors.interactive, maxWidth: 60 },
  barActive: { backgroundColor: Colors.primary },
  step: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, letterSpacing: 0.5 },

  title: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['4xl'], color: Colors.primary, letterSpacing: -1, marginBottom: Spacing[3] },
  subtitle: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.base, color: Colors.textPrimary, lineHeight: 23, marginBottom: Spacing[7] },

  label: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.md, color: Colors.textPrimary, marginBottom: Spacing[2] },
  input: { backgroundColor: Colors.sectionBg, borderRadius: BorderRadius.lg, paddingHorizontal: Spacing[4], height: 58, fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary, marginBottom: Spacing[5] },

  upload: { backgroundColor: Colors.card, borderRadius: BorderRadius.xl, borderWidth: 1.5, borderColor: Colors.border, borderStyle: 'dashed', paddingVertical: Spacing[6], alignItems: 'center' },
  uploadIcon: { width: 52, height: 52, borderRadius: 26, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing[3] },
  uploadPreview: { width: 88, height: 88, marginBottom: Spacing[3] },
  uploadTitle: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.md, color: Colors.textPrimary },
  uploadHint: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textTertiary, marginTop: 2 },

  footer: { backgroundColor: Colors.card, paddingHorizontal: Spacing[5], paddingTop: Spacing[3], shadowColor: Colors.textPrimary, shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.05, shadowRadius: 16, elevation: 8 },
});
