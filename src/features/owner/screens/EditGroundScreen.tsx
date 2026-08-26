import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, TextInput, Image, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import type { OwnerScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { DataService } from '../../../services/data.service';
import type { Venue } from '../../../types/models';

type Props = OwnerScreenProps<'EditGround'>;

const AMENITIES = [
  { key: 'parking',       icon: 'car-outline',   label: 'Parking',        sub: 'On-site parking available' },
  { key: 'washroom',      icon: 'water-outline', label: 'Washroom',       sub: 'Clean restroom facilities' },
  { key: 'changing_room', icon: 'shirt-outline', label: 'Changing Room',  sub: 'Locker & changing facilities' },
  { key: 'water',         icon: 'cafe-outline',  label: 'Drinking Water', sub: 'Purified water available' },
];

export default function EditGroundScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const [venue, setVenue] = useState<Venue | null>(null);
  const [coverImage, setCoverImage] = useState<string | undefined>(undefined);

  useEffect(() => {
    DataService.getVenue(route.params.venueId)
      .then(({ venue: v }) => setVenue(v))
      .catch(() => {});
  }, [route.params.venueId]);

  const [name, setName]           = useState('');
  const [street, setStreet]       = useState('');
  const [area, setArea]           = useState('');
  const [city, setCity]           = useState('');
  const [dayRate, setDayRate]     = useState('');
  const [nightRate, setNightRate] = useState('');
  const [amenities, setAmenities] = useState<Record<string, boolean>>({});
  const [saving, setSaving]       = useState(false);

  useEffect(() => {
    if (!venue) return;
    setName(venue.name);
    setStreet(venue.addressDetails?.street ?? '');
    setArea(venue.addressDetails?.area ?? '');
    setCity(venue.addressDetails?.city ?? venue.city ?? '');
    setDayRate(String(venue.dayRate));
    setNightRate(String(venue.nightRate));
    setCoverImage(venue.coverImage);
    setAmenities(Object.fromEntries(AMENITIES.map((a) => [a.key, venue.amenities?.includes(a.key)])));
  }, [venue]);

  const toggle = (key: string) => setAmenities((prev) => ({ ...prev, [key]: !prev[key] }));

  const pickPhoto = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Allow photo access in Settings to change the cover photo.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [16, 9], quality: 0.8 });
    if (result.canceled) return;
    const uri = result.assets[0].uri;
    setCoverImage(uri);
    DataService.uploadVenuePhotos(route.params.venueId, [uri]).catch(() =>
      Alert.alert('Could not upload photo', 'Please try again.'),
    );
  };

  const save = () => {
    setSaving(true);
    DataService.updateVenue(route.params.venueId, {
      name,
      city,
      address: [street, area, city].filter(Boolean).join(', '),
      addressDetails: { street, area, city },
      dayRate: parseInt(dayRate || '0', 10),
      nightRate: parseInt(nightRate || '0', 10),
      amenities: AMENITIES.filter((a) => amenities[a.key]).map((a) => a.key),
    })
      .then(() => navigation.goBack())
      .catch(() => Alert.alert('Could not save changes', 'Please try again.'))
      .finally(() => setSaving(false));
  };

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        {/* Custom header with back button */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Icon name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Edit Ground</Text>
          <View style={{ width: 24 }} />
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}>
        {/* Photo hero */}
        <TouchableOpacity style={styles.photoHero} activeOpacity={0.85} onPress={pickPhoto}>
          {coverImage && <Image source={{ uri: coverImage }} style={StyleSheet.absoluteFillObject} />}
          <View style={styles.photoOverlay}>
            <View style={styles.photoEditBtn}>
              <Icon name="camera" size={16} color={Colors.primary} />
              <Text style={styles.photoEditText}>Change Photo</Text>
            </View>
          </View>
          {!coverImage && <Icon name="football" size={40} color="rgba(255,255,255,0.4)" />}
        </TouchableOpacity>

        <View style={styles.form}>
          {/* Ground name */}
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Ground Name</Text>
            <View style={styles.fieldRow}>
              <TextInput style={[styles.fieldInput, { flex: 1 }]} value={name} onChangeText={setName} />
              <Icon name="business-outline" size={18} color={Colors.textTertiary} />
            </View>
          </View>

          {/* Location section */}
          <Text style={styles.sectionTitle}>Location</Text>
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Street Name</Text>
            <View style={styles.fieldRow}><TextInput style={[styles.fieldInput, { flex: 1 }]} value={street} onChangeText={setStreet} /></View>
          </View>
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Area</Text>
            <View style={styles.fieldRow}><TextInput style={[styles.fieldInput, { flex: 1 }]} value={area} onChangeText={setArea} /></View>
          </View>
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>City</Text>
            <View style={styles.fieldRow}><TextInput style={[styles.fieldInput, { flex: 1 }]} value={city} onChangeText={setCity} /></View>
          </View>

          {/* Pricing */}
          <Text style={styles.sectionTitle}>Pricing</Text>
          <View style={styles.rateRow}>
            <View style={[styles.field, { flex: 1 }]}>
              <Text style={styles.fieldLabel}>Day Rate (৳/hr)</Text>
              <View style={styles.fieldRow}><TextInput style={[styles.fieldInput, { flex: 1 }]} value={dayRate} onChangeText={setDayRate} keyboardType="numeric" /></View>
            </View>
            <View style={[styles.field, { flex: 1, marginLeft: Spacing[3] }]}>
              <Text style={styles.fieldLabel}>Night Rate (৳/hr)</Text>
              <View style={styles.fieldRow}><TextInput style={[styles.fieldInput, { flex: 1 }]} value={nightRate} onChangeText={setNightRate} keyboardType="numeric" /></View>
            </View>
          </View>

          {/* Amenities */}
          <Text style={styles.sectionTitle}>Amenities</Text>
          <View style={styles.amenitiesCard}>
            {AMENITIES.map((a, i) => (
              <View key={a.key}>
                <TouchableOpacity style={styles.amenityRow} onPress={() => toggle(a.key)} activeOpacity={0.7}>
                  <View style={styles.amenityIconBox}>
                    <Icon name={a.icon as any} size={18} color={amenities[a.key] ? Colors.primary : Colors.textTertiary} />
                  </View>
                  <View style={styles.amenityInfo}>
                    <Text style={styles.amenityLabel}>{a.label}</Text>
                    <Text style={styles.amenitySub}>{a.sub}</Text>
                  </View>
                  <View style={[styles.checkbox, amenities[a.key] && styles.checkboxOn]}>
                    {amenities[a.key] && <Icon name="checkmark" size={12} color="#fff" />}
                  </View>
                </TouchableOpacity>
                {i < AMENITIES.length - 1 && <View style={styles.divider} />}
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing[4] }]}>
        <TouchableOpacity style={[styles.saveBtn, saving && { opacity: 0.6 }]} activeOpacity={0.85} onPress={save} disabled={saving}>
          <Icon name="checkmark-circle" size={20} color="#fff" />
          <Text style={styles.saveBtnText}>{saving ? 'Saving…' : 'Save Changes'}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing[5], height: 56, backgroundColor: Colors.primary },
  headerTitle: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.lg, color: '#fff', letterSpacing: -0.3 },

  photoHero: { height: 180, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  photoOverlay: { position: 'absolute', bottom: Spacing[4], right: Spacing[4] },
  photoEditBtn: { flexDirection: 'row', alignItems: 'center', gap: Spacing[1], backgroundColor: '#fff', borderRadius: BorderRadius.xl, paddingHorizontal: Spacing[3], paddingVertical: Spacing[2] },
  photoEditText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.primary },

  form: { paddingHorizontal: Spacing[5], paddingTop: Spacing[4] },
  field: { marginBottom: Spacing[3] },
  fieldLabel: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, marginBottom: Spacing[2] },
  fieldRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.card, borderRadius: BorderRadius.xl, borderWidth: 1, borderColor: Colors.borderLight, paddingHorizontal: Spacing[4], height: 52 },
  fieldInput: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.base, color: Colors.textPrimary },

  sectionTitle: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary, marginBottom: Spacing[3], marginTop: Spacing[2] },

  segmented: { flexDirection: 'row', backgroundColor: Colors.card, borderRadius: BorderRadius.xl, padding: 4, marginBottom: Spacing[3], borderWidth: 1, borderColor: Colors.borderLight },
  segBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing[1], borderRadius: BorderRadius.lg, paddingVertical: Spacing[2] },
  segBtnActive: { backgroundColor: Colors.primary },
  segText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.textSecondary },
  segTextActive: { color: '#fff' },

  mapBox: { height: 180, backgroundColor: '#E8F5EE', borderRadius: BorderRadius.xl, alignItems: 'center', justifyContent: 'center', gap: Spacing[2], marginBottom: Spacing[3] },
  mapText: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.sm, color: Colors.textSecondary },
  confirmLocBtn: { backgroundColor: Colors.primary, borderRadius: BorderRadius.xl, paddingHorizontal: Spacing[5], paddingVertical: Spacing[2], marginTop: Spacing[2] },
  confirmLocText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: '#fff' },

  rateRow: { flexDirection: 'row' },

  amenitiesHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: Spacing[2], marginBottom: Spacing[3] },
  addAmenityBtn: { width: 30, height: 30, borderRadius: BorderRadius.lg, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },

  amenitiesCard: { backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], overflow: 'hidden', borderWidth: 1, borderColor: Colors.borderLight, marginBottom: Spacing[3] },
  amenityRow: { flexDirection: 'row', alignItems: 'center', padding: Spacing[4] },
  amenityIconBox: { width: 40, height: 40, borderRadius: BorderRadius.lg, backgroundColor: Colors.pageBg, alignItems: 'center', justifyContent: 'center', marginRight: Spacing[3] },
  amenityInfo: { flex: 1 },
  amenityLabel: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary, marginBottom: 2 },
  amenitySub: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary },
  checkbox: { width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center' },
  checkboxOn: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  divider: { height: 1, backgroundColor: Colors.borderLight, marginLeft: Spacing[4] + 40 + Spacing[3] },

  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: Colors.card, borderTopWidth: 1, borderTopColor: Colors.borderLight, paddingHorizontal: Spacing[5], paddingTop: Spacing[4] },
  saveBtn: { backgroundColor: Colors.primary, borderRadius: BorderRadius['2xl'], height: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing[2], shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25, shadowRadius: 12, elevation: 4 },
  saveBtnText: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.base, color: '#fff' },
});
