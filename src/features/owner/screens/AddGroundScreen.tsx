import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';

type LocationMode = 'map' | 'manual';

const AMENITIES = [
  { key: 'parking',      icon: 'car-outline',    label: 'Parking',        sub: 'On-site parking available' },
  { key: 'washroom',     icon: 'water-outline',  label: 'Washroom',       sub: 'Clean restroom facilities' },
  { key: 'changingRoom', icon: 'shirt-outline',  label: 'Changing Room',  sub: 'Locker & changing facilities' },
  { key: 'water',        icon: 'cafe-outline',   label: 'Drinking Water', sub: 'Purified water available' },
];

export default function AddGroundScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const [name, setName]                 = useState('');
  const [locationMode, setLocationMode] = useState<LocationMode>('map');
  const [street, setStreet]             = useState('');
  const [area, setArea]                 = useState('');
  const [city, setCity]                 = useState('');
  const [dayRate, setDayRate]           = useState('');
  const [nightRate, setNightRate]       = useState('');
  const [amenities, setAmenities]       = useState<Record<string, boolean>>({
    parking: false, washroom: false, changingRoom: false, water: false,
  });

  const toggle = (key: string) => setAmenities((prev) => ({ ...prev, [key]: !prev[key] }));

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader title="Add New Ground" onBack={() => navigation.goBack()} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}>
        {/* Photo upload placeholder */}
        <View style={styles.photoBox}>
          <Icon name="camera-outline" size={32} color={Colors.textTertiary} />
          <Text style={styles.photoText}>Tap to add ground photo</Text>
        </View>

        <View style={styles.form}>
          {/* Ground name */}
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Ground Name</Text>
            <View style={styles.fieldRow}>
              <TextInput
                style={[styles.fieldInput, { flex: 1 }]}
                value={name}
                onChangeText={setName}
                placeholder="e.g. Bashundhara Arena"
                placeholderTextColor={Colors.textTertiary}
              />
              <Icon name="business-outline" size={18} color={Colors.textTertiary} />
            </View>
          </View>

          {/* Location */}
          <Text style={styles.sectionTitle}>Location</Text>
          <View style={styles.segmented}>
            <TouchableOpacity
              style={[styles.segBtn, locationMode === 'map' && styles.segBtnActive]}
              onPress={() => setLocationMode('map')}
              activeOpacity={0.8}
            >
              <Icon name="map-outline" size={15} color={locationMode === 'map' ? '#fff' : Colors.textSecondary} />
              <Text style={[styles.segText, locationMode === 'map' && styles.segTextActive]}>Map</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.segBtn, locationMode === 'manual' && styles.segBtnActive]}
              onPress={() => setLocationMode('manual')}
              activeOpacity={0.8}
            >
              <Icon name="create-outline" size={15} color={locationMode === 'manual' ? '#fff' : Colors.textSecondary} />
              <Text style={[styles.segText, locationMode === 'manual' && styles.segTextActive]}>Manual</Text>
            </TouchableOpacity>
          </View>

          {locationMode === 'map' ? (
            <View style={styles.mapBox}>
              <Icon name="location" size={28} color={Colors.primary} />
              <Text style={styles.mapText}>Tap to pin location on map</Text>
              <TouchableOpacity style={styles.confirmLocBtn} activeOpacity={0.8}>
                <Text style={styles.confirmLocText}>Confirm Location</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              {(['Street Name', 'Area / Neighbourhood', 'City'] as const).map((lbl, i) => {
                const vals = [street, area, city];
                const setters = [setStreet, setArea, setCity];
                return (
                  <View key={lbl} style={styles.field}>
                    <Text style={styles.fieldLabel}>{lbl}</Text>
                    <View style={styles.fieldRow}>
                      <TextInput
                        style={[styles.fieldInput, { flex: 1 }]}
                        value={vals[i]}
                        onChangeText={setters[i]}
                        placeholder={lbl}
                        placeholderTextColor={Colors.textTertiary}
                      />
                    </View>
                  </View>
                );
              })}
            </>
          )}

          {/* Pricing */}
          <Text style={styles.sectionTitle}>Pricing</Text>
          <View style={styles.rateRow}>
            <View style={[styles.field, { flex: 1 }]}>
              <Text style={styles.fieldLabel}>Day Rate (৳/hr)</Text>
              <View style={styles.fieldRow}>
                <TextInput style={[styles.fieldInput, { flex: 1 }]} value={dayRate} onChangeText={setDayRate} placeholder="1200" placeholderTextColor={Colors.textTertiary} keyboardType="numeric" />
              </View>
            </View>
            <View style={[styles.field, { flex: 1, marginLeft: Spacing[3] }]}>
              <Text style={styles.fieldLabel}>Night Rate (৳/hr)</Text>
              <View style={styles.fieldRow}>
                <TextInput style={[styles.fieldInput, { flex: 1 }]} value={nightRate} onChangeText={setNightRate} placeholder="1800" placeholderTextColor={Colors.textTertiary} keyboardType="numeric" />
              </View>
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
        <TouchableOpacity style={styles.saveBtn} activeOpacity={0.85}>
          <Icon name="football" size={18} color="#fff" />
          <Text style={styles.saveBtnText}>Save Ground</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  photoBox: { marginHorizontal: Spacing[5], marginTop: Spacing[3], marginBottom: Spacing[4], height: 160, backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], borderWidth: 1.5, borderColor: Colors.border, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', gap: Spacing[2] },
  photoText: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.sm, color: Colors.textTertiary },

  form: { paddingHorizontal: Spacing[5] },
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
