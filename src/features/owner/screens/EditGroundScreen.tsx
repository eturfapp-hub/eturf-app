import React, { useState } from 'react';
import { View, TextInput, Image, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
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
import { venues } from '../../../services/mockData';
import { AMENITY_LABELS } from '../../../constants';

type Props = OwnerScreenProps<'EditGround'>;
const AMENITIES = Object.keys(AMENITY_LABELS);

export default function EditGroundScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const venue = venues.find((v) => v.venueId === route.params.venueId) ?? venues[0];

  const [name, setName] = useState(venue.name);
  const [address, setAddress] = useState(venue.address);
  const [dayRate, setDayRate] = useState(String(venue.dayRate));
  const [nightRate, setNightRate] = useState(String(venue.nightRate));
  const [selected, setSelected] = useState<string[]>(venue.amenities);

  const toggle = (a: string) => setSelected((s) => (s.includes(a) ? s.filter((x) => x !== a) : [...s, a]));

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader title="Edit Ground" onBack={() => navigation.goBack()} rightIcon="trash-outline" />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: Spacing[5], paddingBottom: Spacing[10] }}>
        {/* Photo grid */}
        <SectionLabel style={styles.section}>Photos ({venue.gallery.length}/6)</SectionLabel>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.photoRow}>
          {venue.gallery.slice(0, 4).map((uri, i) => (
            <View key={i} style={styles.photoThumb}>
              <Image source={{ uri }} style={styles.photoImg} />
              <View style={styles.photoRemove}><Icon name="close" size={12} color={Colors.white} /></View>
            </View>
          ))}
          <TouchableOpacity style={styles.photoAdd}>
            <Icon name="add" size={26} color={Colors.primary} />
          </TouchableOpacity>
        </ScrollView>

        <Field label="Ground Name" value={name} onChange={setName} />
        <Field label="Full Address" value={address} onChange={setAddress} multiline />

        <View style={styles.rateRow}>
          <View style={{ flex: 1 }}><Field label="Day Rate (৳/hr)" value={dayRate} onChange={setDayRate} numeric /></View>
          <View style={{ flex: 1 }}><Field label="Night Rate (৳/hr)" value={nightRate} onChange={setNightRate} numeric /></View>
        </View>

        <SectionLabel style={styles.section}>Amenities</SectionLabel>
        <View style={styles.amenityWrap}>
          {AMENITIES.map((a) => (
            <Chip key={a} label={AMENITY_LABELS[a]} active={selected.includes(a)} onPress={() => toggle(a)} style={{ marginRight: Spacing[2], marginBottom: Spacing[2] }} />
          ))}
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing[3] }]}>
        <Button label="Save Changes" size="lg" leftIcon={<Icon name="checkmark-circle" size={20} color={Colors.white} />} onPress={() => navigation.goBack()} />
      </View>
    </View>
  );
}

function Field({ label, value, onChange, multiline, numeric }: {
  label: string; value: string; onChange: (t: string) => void; multiline?: boolean; numeric?: boolean;
}) {
  return (
    <View style={styles.field}>
      <SectionLabel style={styles.fieldLabel}>{label}</SectionLabel>
      <TextInput
        value={value}
        onChangeText={onChange}
        multiline={multiline}
        keyboardType={numeric ? 'number-pad' : 'default'}
        style={[styles.input, multiline && styles.textarea]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  section: { marginTop: Spacing[2], marginBottom: Spacing[3] },
  photoRow: { gap: Spacing[3], paddingBottom: Spacing[5] },
  photoThumb: { width: 96, height: 96, borderRadius: BorderRadius.xl, overflow: 'hidden', backgroundColor: Colors.interactive },
  photoImg: { width: '100%', height: '100%' },
  photoRemove: { position: 'absolute', top: 5, right: 5, width: 20, height: 20, borderRadius: 10, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' },
  photoAdd: { width: 96, height: 96, borderRadius: BorderRadius.xl, backgroundColor: Colors.card, borderWidth: 1.5, borderColor: Colors.border, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },

  field: { marginBottom: Spacing[4] },
  fieldLabel: { marginBottom: Spacing[2], color: Colors.textSecondary },
  input: { backgroundColor: Colors.card, borderRadius: BorderRadius.xl, paddingHorizontal: Spacing[4], height: 54, fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  textarea: { height: 88, paddingTop: Spacing[3], textAlignVertical: 'top' },
  rateRow: { flexDirection: 'row', gap: Spacing[3] },

  amenityWrap: { flexDirection: 'row', flexWrap: 'wrap' },

  footer: { backgroundColor: Colors.card, paddingHorizontal: Spacing[5], paddingTop: Spacing[3], shadowColor: Colors.textPrimary, shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.05, shadowRadius: 16, elevation: 8 },
});
