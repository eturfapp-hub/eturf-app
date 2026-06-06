import React, { useState } from 'react';
import { View, Text, TextInput, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { OwnerScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { Button } from '../../../components/ui/Button';
import { Chip } from '../../../components/ui/Chip';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { SectionLabel } from '../../../components/ui/SectionLabel';
import { AMENITY_LABELS } from '../../../constants';

type Props = OwnerScreenProps<'AddGround'>;

const AMENITIES = Object.keys(AMENITY_LABELS);

export default function AddGroundScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [dayRate, setDayRate] = useState('');
  const [nightRate, setNightRate] = useState('');
  const [selected, setSelected] = useState<string[]>(['parking', 'floodlights']);

  const toggle = (a: string) => setSelected((s) => (s.includes(a) ? s.filter((x) => x !== a) : [...s, a]));

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader title="Add New Ground" onBack={() => navigation.goBack()} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: Spacing[5], paddingBottom: Spacing[10] }}>
        {/* Photo upload */}
        <TouchableOpacity style={styles.photoUpload} activeOpacity={0.7}>
          <View style={styles.photoIcon}><Icon name="camera" size={24} color={Colors.primary} /></View>
          <Text style={styles.photoTitle}>Add Cover Photo</Text>
          <Text style={styles.photoHint}>Up to 6 photos · JPG, PNG</Text>
        </TouchableOpacity>

        <Field label="Ground Name" value={name} onChange={setName} placeholder="e.g. Bashundhara Turf Arena" />
        <Field label="Full Address" value={address} onChange={setAddress} placeholder="Enter complete address..." multiline />

        <View style={styles.rateRow}>
          <View style={{ flex: 1 }}><Field label="Day Rate (৳/hr)" value={dayRate} onChange={setDayRate} placeholder="2000" numeric /></View>
          <View style={{ flex: 1 }}><Field label="Night Rate (৳/hr)" value={nightRate} onChange={setNightRate} placeholder="2500" numeric /></View>
        </View>

        <SectionLabel style={styles.section}>Amenities</SectionLabel>
        <View style={styles.amenityWrap}>
          {AMENITIES.map((a) => (
            <Chip key={a} label={AMENITY_LABELS[a]} active={selected.includes(a)} onPress={() => toggle(a)} style={{ marginRight: Spacing[2], marginBottom: Spacing[2] }} />
          ))}
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing[3] }]}>
        <Button label="Submit Ground" size="lg" onPress={() => navigation.goBack()} />
      </View>
    </View>
  );
}

function Field({ label, value, onChange, placeholder, multiline, numeric }: {
  label: string; value: string; onChange: (t: string) => void; placeholder: string; multiline?: boolean; numeric?: boolean;
}) {
  return (
    <View style={styles.field}>
      <SectionLabel style={styles.fieldLabel}>{label}</SectionLabel>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={Colors.textTertiary}
        multiline={multiline}
        keyboardType={numeric ? 'number-pad' : 'default'}
        style={[styles.input, multiline && styles.textarea]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  photoUpload: { backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], borderWidth: 1.5, borderColor: Colors.border, borderStyle: 'dashed', paddingVertical: Spacing[7], alignItems: 'center', marginBottom: Spacing[5] },
  photoIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing[3] },
  photoTitle: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.md, color: Colors.textPrimary },
  photoHint: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textTertiary, marginTop: 2 },

  field: { marginBottom: Spacing[4] },
  fieldLabel: { marginBottom: Spacing[2], color: Colors.textSecondary },
  input: { backgroundColor: Colors.card, borderRadius: BorderRadius.xl, paddingHorizontal: Spacing[4], height: 54, fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  textarea: { height: 88, paddingTop: Spacing[3], textAlignVertical: 'top' },
  rateRow: { flexDirection: 'row', gap: Spacing[3] },

  section: { marginTop: Spacing[3], marginBottom: Spacing[3] },
  amenityWrap: { flexDirection: 'row', flexWrap: 'wrap' },

  footer: { backgroundColor: Colors.card, paddingHorizontal: Spacing[5], paddingTop: Spacing[3], shadowColor: Colors.textPrimary, shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.05, shadowRadius: 16, elevation: 8 },
});
