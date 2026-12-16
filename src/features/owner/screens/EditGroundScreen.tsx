import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Image,
  Alert,
  Modal,
  Switch,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import type { OwnerScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon, type IconName } from '../../../components/ui/Icon';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';
import { DataService } from '../../../services/data.service';
import { useAuthStore } from '../../../store/authStore';
import type { Venue, Pitch } from '../../../types/models';
import { BD_DIVISIONS, BD_DIVISIONS_LIST } from '../../../utils/bdLocation';

type Props = OwnerScreenProps<'EditGround'>;

// ── 11 Canonical Amenities (mirrors owner web portal) ─────────────────────────
interface AmenityItem {
  key: string;
  label: string;
  description: string;
  icon: IconName;
}

const AMENITIES_LIST: AmenityItem[] = [
  { key: 'Parking', label: 'Free Parking', description: 'Available for players', icon: 'car-outline' },
  { key: 'Washroom', label: 'Washroom', description: 'Clean & accessible facilities', icon: 'water-outline' },
  { key: 'Changing Room', label: 'Changing Rooms', description: 'Lockers & benches', icon: 'shirt-outline' },
  { key: 'Drinking Water', label: 'Drinking Water', description: 'Free purified supply', icon: 'cafe-outline' },
  { key: 'Floodlights', label: 'Floodlights', description: 'Night match lighting', icon: 'flash-outline' },
  { key: 'CCTV Security', label: 'CCTV Security', description: '24/7 video surveillance', icon: 'shield-checkmark-outline' },
  { key: 'First Aid', label: 'First Aid', description: 'Medical kit on site', icon: 'medkit-outline' },
  { key: 'Synthetic Turf', label: 'Synthetic Turf', description: 'Pro-grade artificial grass', icon: 'sparkles-outline' },
  { key: 'Canteen', label: 'Cafeteria / Canteen', description: 'Refreshments & snacks', icon: 'fast-food-outline' },
  { key: 'WiFi', label: 'High-Speed Wi-Fi', description: 'Free player access', icon: 'wifi-outline' },
  { key: 'Rooftop View', label: 'Rooftop / Gallery', description: 'Spectator view area', icon: 'eye-outline' },
];

const AMENITY_CANONICAL_MAP: Record<string, string> = {
  parking: 'Parking',
  'free parking': 'Parking',
  washroom: 'Washroom',
  washrooms: 'Washroom',
  'changing room': 'Changing Room',
  'changing rooms': 'Changing Room',
  changing_room: 'Changing Room',
  'drinking water': 'Drinking Water',
  drinking_water: 'Drinking Water',
  water: 'Drinking Water',
  floodlights: 'Floodlights',
  'night lights': 'Floodlights',
  cctv: 'CCTV Security',
  'cctv security': 'CCTV Security',
  cctv_security: 'CCTV Security',
  'first aid': 'First Aid',
  first_aid: 'First Aid',
  'synthetic turf': 'Synthetic Turf',
  synthetic_turf: 'Synthetic Turf',
  canteen: 'Canteen',
  cafeteria: 'Canteen',
  wifi: 'WiFi',
  'wi-fi': 'WiFi',
  'rooftop view': 'Rooftop View',
  rooftop_view: 'Rooftop View',
};

function normalizeAmenities(rawAmenities?: string[]): Set<string> {
  if (!rawAmenities || !Array.isArray(rawAmenities)) return new Set();
  const validKeys = new Set(AMENITIES_LIST.map((a) => a.key));
  const set = new Set<string>();
  for (const raw of rawAmenities) {
    if (!raw) continue;
    const trimmed = String(raw).trim();
    const lower = trimmed.toLowerCase().replace(/-/g, ' ');
    const mapped = AMENITY_CANONICAL_MAP[lower] || AMENITY_CANONICAL_MAP[trimmed.toLowerCase()];
    if (mapped && validKeys.has(mapped)) {
      set.add(mapped);
    } else if (validKeys.has(trimmed)) {
      set.add(trimmed);
    }
  }
  return set;
}

// ── Time helper options ───────────────────────────────────────────────────────
const TIME_OPTIONS = Array.from({ length: 24 }, (_, i) => {
  const hour = i;
  const time = `${String(hour).padStart(2, '0')}:00`;
  const period = hour < 12 ? 'AM' : 'PM';
  const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
  const label = `${displayHour}:00 ${period}`;
  return { value: time, label: i === 0 ? `${time} (${label} - Midnight)` : `${time} (${label})` };
});

export default function EditGroundScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const venueId = route.params.venueId;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [venue, setVenue] = useState<Venue | null>(null);
  const [pitches, setPitches] = useState<Pitch[]>([]);

  // ── Form State ─────────────────────────────────────────────────────────────
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<'active' | 'inactive'>('active');

  // Bangladesh location
  const [division, setDivision] = useState<string>('Dhaka');
  const [district, setDistrict] = useState<string>('Dhaka');
  const [thana, setThana] = useState('');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('Dhaka');

  // Coordinates
  const [lat, setLat] = useState<number | undefined>(undefined);
  const [lng, setLng] = useState<number | undefined>(undefined);
  const [locating, setLocating] = useState(false);

  // Rates
  const [dayRate, setDayRate] = useState('');
  const [nightRate, setNightRate] = useState('');
  // How players pay (D-22). Only the owner sets it: the server refuses it from staff, so staff neither see nor send it.
  const isOwner = useAuthStore((s) => s.role) === 'owner';
  const [paymentPolicy, setPaymentPolicy] = useState<'full' | 'half'>('full');

  // Auto slot generation
  const [autoGenerateSlots, setAutoGenerateSlots] = useState(true);
  const [slotStartTime, setSlotStartTime] = useState('06:00');
  const [slotEndTime, setSlotEndTime] = useState('00:00');

  // Photos
  const [coverImage, setCoverImage] = useState<string | undefined>(undefined);
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Amenities
  const [selectedAmenities, setSelectedAmenities] = useState<Set<string>>(new Set());

  // Modals
  const [divisionModalOpen, setDivisionModalOpen] = useState(false);
  const [districtModalOpen, setDistrictModalOpen] = useState(false);
  const [startTimeModalOpen, setStartTimeModalOpen] = useState(false);
  const [endTimeModalOpen, setEndTimeModalOpen] = useState(false);

  // Pitch modal
  const [pitchModalOpen, setPitchModalOpen] = useState(false);
  const [editingPitch, setEditingPitch] = useState<Pitch | null>(null);
  const [pitchName, setPitchName] = useState('');
  const [pitchType, setPitchType] = useState<'5-a-side' | '7-a-side' | '11-a-side'>('5-a-side');
  const [pitchSurface, setPitchSurface] = useState<'artificial' | 'grass' | 'futsal'>('artificial');
  const [pitchDayRate, setPitchDayRate] = useState('');
  const [pitchNightRate, setPitchNightRate] = useState('');
  const [savingPitch, setSavingPitch] = useState(false);

  // ── Fetch Initial Ground Data ──────────────────────────────────────────────
  const loadGroundData = async () => {
    try {
      const res = await DataService.getVenue(venueId);
      const v = res.venue;
      setVenue(v);
      setPitches(res.pitches || v.pitches || []);

      setName(v.name || '');
      setDescription(v.description || '');
      setStatus(v.status === 'inactive' ? 'inactive' : 'active');

      // Structured address
      const initialDiv = v.division || 'Dhaka';
      const initialDist = v.district || 'Dhaka';
      setDivision(initialDiv);
      setDistrict(initialDist);
      setThana(v.thana || v.addressDetails?.area || '');
      setStreet(v.street || v.addressDetails?.street || '');
      setCity(v.city || initialDist || 'Dhaka');

      // GPS
      if (v.location?.latitude && v.location?.longitude) {
        setLat(v.location.latitude);
        setLng(v.location.longitude);
      }

      // Rates
      setDayRate(String(v.dayRate || '0'));
      setNightRate(String(v.nightRate || '0'));
      setPaymentPolicy(v.paymentPolicy === 'half' ? 'half' : 'full');

      // Slot generation
      setAutoGenerateSlots(v.autoGenerateSlots ?? true);
      setSlotStartTime(v.slotStartTime || '06:00');
      setSlotEndTime(v.slotEndTime || '00:00');

      // Photos
      setCoverImage(v.coverImage);
      setGalleryImages(v.images || v.gallery || []);

      // Amenities
      setSelectedAmenities(normalizeAmenities(v.amenities));
    } catch {
      Alert.alert('Error', 'Unable to load ground details. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGroundData();
  }, [venueId]);

  // Handle Division change
  const handleSelectDivision = (div: string) => {
    setDivision(div);
    const districtsForDiv = BD_DIVISIONS[div] || [];
    const firstDistrict = districtsForDiv[0] || div;
    setDistrict(firstDistrict);
    setCity(firstDistrict);
    setDivisionModalOpen(false);
  };

  const handleSelectDistrict = (dist: string) => {
    setDistrict(dist);
    setCity(dist);
    setDistrictModalOpen(false);
  };

  // Toggle amenity
  const toggleAmenity = (key: string) => {
    setSelectedAmenities((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  // ── Cover Photo Picker ─────────────────────────────────────────────────────
  const pickCoverPhoto = async () => {
    const { status: perm } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (perm !== 'granted') {
      Alert.alert('Permission needed', 'Please allow photo library access in Settings to change photos.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.85,
    });
    if (result.canceled || !result.assets[0]?.uri) return;
    const uri = result.assets[0].uri;
    setCoverImage(uri);

    try {
      setUploadingPhoto(true);
      await DataService.uploadVenuePhotos(venueId, [uri]);
    } catch {
      Alert.alert('Upload Failed', 'Could not upload cover photo. Please try again.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  // ── Gallery Photo Picker ───────────────────────────────────────────────────
  const addGalleryPhoto = async () => {
    if (galleryImages.length >= 6) {
      Alert.alert('Limit Reached', 'You can upload up to 6 gallery photos.');
      return;
    }
    const { status: perm } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (perm !== 'granted') {
      Alert.alert('Permission needed', 'Please allow photo library access in Settings.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.85,
    });
    if (result.canceled || !result.assets[0]?.uri) return;
    const uri = result.assets[0].uri;

    try {
      setUploadingPhoto(true);
      const updated = await DataService.uploadVenuePhotos(venueId, [uri]);
      if (updated?.images) {
        setGalleryImages(updated.images);
      } else {
        setGalleryImages((prev) => [...prev, uri]);
      }
    } catch {
      Alert.alert('Upload Failed', 'Could not upload photo. Please try again.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const removeGalleryPhoto = (photoUrl: string) => {
    Alert.alert('Delete Photo', 'Are you sure you want to delete this gallery photo?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await DataService.deleteVenuePhoto(venueId, photoUrl);
            setGalleryImages((prev) => prev.filter((p) => p !== photoUrl));
          } catch {
            Alert.alert('Error', 'Could not delete photo. Please try again.');
          }
        },
      },
    ]);
  };

  // ── GPS Coordinate Fetcher ────────────────────────────────────────────────
  const fetchCurrentLocation = async () => {
    try {
      setLocating(true);
      const { status: perm } = await Location.requestForegroundPermissionsAsync();
      if (perm !== 'granted') {
        Alert.alert('Permission Denied', 'Please grant location permissions to capture current GPS coordinates.');
        return;
      }
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setLat(loc.coords.latitude);
      setLng(loc.coords.longitude);
      Alert.alert('GPS Calibrated', `Latitude: ${loc.coords.latitude.toFixed(4)}, Longitude: ${loc.coords.longitude.toFixed(4)}`);
    } catch {
      Alert.alert('GPS Error', 'Failed to retrieve current device coordinates.');
    } finally {
      setLocating(false);
    }
  };

  // ── Pitch Modal Handlers ───────────────────────────────────────────────────
  const openAddPitch = () => {
    setEditingPitch(null);
    setPitchName('');
    setPitchType('5-a-side');
    setPitchSurface('artificial');
    setPitchDayRate(dayRate || '1500');
    setPitchNightRate(nightRate || '2000');
    setPitchModalOpen(true);
  };

  const openEditPitch = (p: Pitch) => {
    setEditingPitch(p);
    setPitchName(p.name);
    setPitchType(p.type || '5-a-side');
    setPitchSurface(p.surface || 'artificial');
    setPitchDayRate(String(p.defaultDayRate ?? dayRate ?? 0));
    setPitchNightRate(String(p.defaultNightRate ?? nightRate ?? 0));
    setPitchModalOpen(true);
  };

  const savePitch = async () => {
    if (!pitchName.trim()) {
      Alert.alert('Pitch Name Required', 'Please enter a name or identifier for this pitch (e.g. Court A).');
      return;
    }
    setSavingPitch(true);
    try {
      const payload = {
        name: pitchName.trim(),
        type: pitchType,
        surface: pitchSurface,
        defaultDayRate: parseInt(pitchDayRate || dayRate || '0', 10),
        defaultNightRate: parseInt(pitchNightRate || nightRate || '0', 10),
      };

      if (editingPitch) {
        await DataService.updatePitch(venueId, editingPitch.pitchId, payload);
      } else {
        await DataService.createPitch(venueId, payload);
      }
      setPitchModalOpen(false);
      // Refresh pitches
      const refreshed = await DataService.getVenue(venueId);
      setPitches(refreshed.pitches || []);
    } catch {
      Alert.alert('Error', 'Could not save pitch details.');
    } finally {
      setSavingPitch(false);
    }
  };

  // ── Save Ground ────────────────────────────────────────────────────────────
  const handleSave = async () => {
    if (!name.trim() || name.trim().length < 2) {
      Alert.alert('Ground Name Required', 'Please provide a ground name with at least 2 characters.');
      return;
    }

    const resolvedCity = city.trim() || district || division || 'Dhaka';
    const computedAddress = [street.trim(), thana.trim(), district, division].filter(Boolean).join(', ') || resolvedCity;

    setSaving(true);
    try {
      await DataService.updateVenue(venueId, {
        name: name.trim(),
        description: description.trim(),
        status,
        division,
        district,
        thana: thana.trim(),
        street: street.trim(),
        city: resolvedCity,
        address: computedAddress,
        addressDetails: {
          street: street.trim(),
          area: thana.trim(),
          city: resolvedCity,
        },
        dayRate: parseInt(dayRate || '0', 10),
        nightRate: parseInt(nightRate || '0', 10),
        ...(isOwner ? { paymentPolicy } : {}),
        autoGenerateSlots,
        slotStartTime,
        slotEndTime,
        lat: lat ?? 23.8223,
        lng: lng ?? 90.4271,
        amenities: Array.from(selectedAmenities),
      });

      Alert.alert('Success', 'Ground details updated successfully.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch {
      Alert.alert('Save Failed', 'Could not save ground changes. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const computedAddressPreview = [street.trim(), thana.trim(), district, division].filter(Boolean).join(', ');

  if (loading) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <ScreenHeader title="Edit Ground" onBack={() => navigation.goBack()} />
        <LoadingSpinner fullScreen message="Loading ground details..." />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader
          title="Edit Ground"
          onBack={() => navigation.goBack()}
          rightElement={
            <TouchableOpacity onPress={handleSave} disabled={saving} style={styles.headerSaveBtn}>
              {saving ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.headerSaveText}>Save</Text>
              )}
            </TouchableOpacity>
          }
        />
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: insets.bottom + 90 }}
          keyboardShouldPersistTaps="handled"
        >
          {/* Cover Photo Hero */}
          <TouchableOpacity style={styles.coverHero} activeOpacity={0.9} onPress={pickCoverPhoto}>
            {coverImage ? (
              <Image source={{ uri: coverImage }} style={StyleSheet.absoluteFillObject} />
            ) : (
              <View style={styles.coverPlaceholder}>
                <Icon name="football-outline" size={48} color="rgba(255,255,255,0.4)" />
                <Text style={styles.coverPlaceholderText}>Add Ground Cover Photo</Text>
              </View>
            )}
            {venue && venue.avgRating > 0 && (
              <View style={styles.ratingPill}>
                <Icon name="star" size={12} color="#F5A623" />
                <Text style={styles.ratingPillText}>{venue.avgRating.toFixed(1)} ({venue.totalReviews})</Text>
              </View>
            )}
            <View style={styles.coverBadge}>
              <Icon name="camera" size={14} color={Colors.primary} />
              <Text style={styles.coverBadgeText}>Change Cover</Text>
            </View>
            {uploadingPhoto && (
              <View style={styles.uploadingOverlay}>
                <ActivityIndicator size="large" color="#fff" />
              </View>
            )}
          </TouchableOpacity>

          {/* Gallery Photos Strip */}
          <View style={styles.gallerySection}>
            <View style={styles.galleryHead}>
              <Text style={styles.sectionSubtitle}>GALLERY PHOTOS ({galleryImages.length}/6)</Text>
              <Text style={styles.galleryTip}>Help players visualize your turf</Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.galleryRow}>
              {galleryImages.map((uri, idx) => (
                <View key={`img-${idx}`} style={styles.galleryThumbWrap}>
                  <Image source={{ uri }} style={styles.galleryThumb} />
                  <TouchableOpacity accessibilityRole="button" accessibilityLabel="Remove photo"
                    style={styles.galleryRemoveBtn}
                    onPress={() => removeGalleryPhoto(uri)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Icon name="close" size={12} color="#fff" />
                  </TouchableOpacity>
                </View>
              ))}
              {galleryImages.length < 6 && (
                <TouchableOpacity style={styles.galleryAddBtn} onPress={addGalleryPhoto} activeOpacity={0.75}>
                  <Icon name="add" size={24} color={Colors.primary} />
                  <Text style={styles.galleryAddText}>Add Photo</Text>
                </TouchableOpacity>
              )}
            </ScrollView>
          </View>

          <View style={styles.formContainer}>
            {/* ── Status Segmented Switch ───────────────────────────────────── */}
            <Text style={styles.sectionTitle}>Ground Status</Text>
            <View style={styles.statusSegment}>
              <TouchableOpacity
                style={[styles.statusBtn, status === 'active' && styles.statusBtnActive]}
                onPress={() => setStatus('active')}
                activeOpacity={0.8}
              >
                <Icon
                  name="checkmark-circle"
                  size={16}
                  color={status === 'active' ? '#fff' : Colors.textSecondary}
                />
                <Text style={[styles.statusBtnText, status === 'active' && styles.statusBtnTextActive]}>
                  Active (Open for Bookings)
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.statusBtn, status === 'inactive' && styles.statusBtnInactive]}
                onPress={() => setStatus('inactive')}
                activeOpacity={0.8}
              >
                <Icon
                  name="pause-circle"
                  size={16}
                  color={status === 'inactive' ? '#fff' : Colors.textSecondary}
                />
                <Text style={[styles.statusBtnText, status === 'inactive' && styles.statusBtnTextInactive]}>
                  Inactive (Maintenance)
                </Text>
              </TouchableOpacity>
            </View>

            {/* ── Ground Identity ───────────────────────────────────────────── */}
            <Text style={styles.sectionTitle}>Facility Identity</Text>
            <View style={styles.card}>
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Ground Name *</Text>
                <View style={styles.inputRow}>
                  <TextInput accessibilityLabel="Ground name"
                    style={styles.textInput}
                    value={name}
                    onChangeText={setName}
                    placeholder="e.g. Arena Turf Chittagong"
                    placeholderTextColor={Colors.textTertiary}
                  />
                  <Icon name="business-outline" size={18} color={Colors.textTertiary} />
                </View>
              </View>

              <View style={styles.field}>
                <View style={styles.labelCountRow}>
                  <Text style={styles.fieldLabel}>Overview & Rules</Text>
                  <Text style={styles.charCount}>{description.length}/500</Text>
                </View>
                <TextInput accessibilityLabel="Overview and rules"
                  style={[styles.textInput, styles.textArea]}
                  value={description}
                  onChangeText={setDescription}
                  multiline
                  numberOfLines={3}
                  maxLength={500}
                  placeholder="Describe your turf facilities, spike footwear policy, parking access, etc."
                  placeholderTextColor={Colors.textTertiary}
                />
              </View>
            </View>

            {/* ── Bangladesh Structured Location ────────────────────────────── */}
            <Text style={styles.sectionTitle}>Bangladesh Location</Text>
            <View style={styles.card}>
              <View style={styles.dropdownRow}>
                {/* Division */}
                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldLabel}>Division *</Text>
                  <TouchableOpacity
                    style={styles.selectorBtn}
                    onPress={() => setDivisionModalOpen(true)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.selectorBtnText}>{division}</Text>
                    <Icon name="chevron-down" size={16} color={Colors.textSecondary} />
                  </TouchableOpacity>
                </View>

                {/* District */}
                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldLabel}>District *</Text>
                  <TouchableOpacity
                    style={styles.selectorBtn}
                    onPress={() => setDistrictModalOpen(true)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.selectorBtnText}>{district}</Text>
                    <Icon name="chevron-down" size={16} color={Colors.textSecondary} />
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Thana / Area (Upazila)</Text>
                <View style={styles.inputRow}>
                  <TextInput accessibilityLabel="Area"
                    style={styles.textInput}
                    value={thana}
                    onChangeText={setThana}
                    placeholder="e.g. Uttara, Mirpur, Panchlaish"
                    placeholderTextColor={Colors.textTertiary}
                  />
                  <Icon name="location-outline" size={18} color={Colors.textTertiary} />
                </View>
              </View>

              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Building / Street Address</Text>
                <View style={styles.inputRow}>
                  <TextInput accessibilityLabel="Street address"
                    style={styles.textInput}
                    value={street}
                    onChangeText={setStreet}
                    placeholder="e.g. House 12, Road 27, Sector 6"
                    placeholderTextColor={Colors.textTertiary}
                  />
                  <Icon name="map-outline" size={18} color={Colors.textTertiary} />
                </View>
              </View>

              {computedAddressPreview.length > 0 && (
                <View style={styles.addressPreviewBox}>
                  <Icon name="checkmark-done" size={14} color={Colors.primary} />
                  <Text style={styles.addressPreviewText}>{computedAddressPreview}</Text>
                </View>
              )}

              {/* GPS Coordinates Calibration */}
              <View style={styles.gpsRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.gpsLabel}>GPS Coordinates</Text>
                  <Text style={styles.gpsCoords}>
                    {lat && lng ? `${lat.toFixed(4)}, ${lng.toFixed(4)}` : 'Location not calibrated'}
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.gpsBtn}
                  onPress={fetchCurrentLocation}
                  disabled={locating}
                  activeOpacity={0.8}
                >
                  {locating ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <>
                      <Icon name="locate" size={14} color="#fff" />
                      <Text style={styles.gpsBtnText}>Use GPS</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </View>

            {/* ── Base Pricing / Rates ──────────────────────────────────────── */}
            <Text style={styles.sectionTitle}>Base Hourly Rates</Text>
            <View style={styles.card}>
              <View style={styles.rateGrid}>
                <View style={styles.rateCol}>
                  <Text style={styles.fieldLabel}>☀️ Day Rate (৳/hr)</Text>
                  <View style={styles.inputRow}>
                    <Text style={styles.currencyPrefix}>৳</Text>
                    <TextInput accessibilityLabel="Day rate (৳ per hour)"
                      style={styles.textInput}
                      value={dayRate}
                      onChangeText={setDayRate}
                      keyboardType="numeric"
                      placeholder="1200"
                      placeholderTextColor={Colors.textTertiary}
                    />
                  </View>
                </View>
                <View style={styles.rateCol}>
                  <Text style={styles.fieldLabel}>🌙 Night Rate (৳/hr)</Text>
                  <View style={styles.inputRow}>
                    <Text style={styles.currencyPrefix}>৳</Text>
                    <TextInput accessibilityLabel="Night rate (৳ per hour)"
                      style={styles.textInput}
                      value={nightRate}
                      onChangeText={setNightRate}
                      keyboardType="numeric"
                      placeholder="1800"
                      placeholderTextColor={Colors.textTertiary}
                    />
                  </View>
                </View>
              </View>
            </View>

            {/* ── How players pay ─────────────────────────────────────────── */}
            {isOwner ? (
              <>
                <Text style={styles.sectionTitle}>How Players Pay</Text>
                <View style={styles.card}>
                  {([
                    { id: 'full' as const, title: 'Full payment online', sub: 'Players pay the whole price by bKash or Nagad when they book.' },
                    { id: 'half' as const, title: 'Half online, half at the ground', sub: 'Players pay about half online to hold the slot and the rest in cash at your ground. eTurf\'s service fee is always taken from the online part.' },
                  ]).map((o) => {
                    const sel = paymentPolicy === o.id;
                    return (
                      <TouchableOpacity
                        key={o.id}
                        style={[styles.policyOption, sel && styles.policyOptionSel]}
                        onPress={() => setPaymentPolicy(o.id)}
                        activeOpacity={0.85}
                        accessibilityRole="radio"
                        accessibilityState={{ selected: sel }}
                        accessibilityLabel={o.title}
                      >
                        <Icon name={sel ? 'radio-button-on' : 'radio-button-off'} size={22} color={sel ? Colors.primary : Colors.textTertiary} />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.policyTitle}>{o.title}</Text>
                          <Text style={styles.policySub}>{o.sub}</Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </>
            ) : null}

            {/* ── Operating Hours & Auto-Slot Generation ────────────────────── */}
            <Text style={styles.sectionTitle}>Operating Hours & Slots</Text>
            <View style={styles.card}>
              <View style={styles.switchRow}>
                <View style={{ flex: 1, paddingRight: Spacing[3] }}>
                  <Text style={styles.switchTitle}>Auto-Generate Daily Slots</Text>
                  <Text style={styles.switchSub}>Maintains open slots automatically 14 days ahead</Text>
                </View>
                <Switch
                  value={autoGenerateSlots}
                  onValueChange={setAutoGenerateSlots}
                  trackColor={{ false: Colors.border, true: Colors.primary }}
                  thumbColor="#fff"
                />
              </View>

              {autoGenerateSlots && (
                <View style={styles.hoursContainer}>
                  <View style={styles.dropdownRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.fieldLabel}>Opening Hour</Text>
                      <TouchableOpacity
                        style={styles.selectorBtn}
                        onPress={() => setStartTimeModalOpen(true)}
                        activeOpacity={0.8}
                      >
                        <Text style={styles.selectorBtnText}>{slotStartTime}</Text>
                        <Icon name="time-outline" size={16} color={Colors.textSecondary} />
                      </TouchableOpacity>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.fieldLabel}>Closing Hour</Text>
                      <TouchableOpacity
                        style={styles.selectorBtn}
                        onPress={() => setEndTimeModalOpen(true)}
                        activeOpacity={0.8}
                      >
                        <Text style={styles.selectorBtnText}>{slotEndTime === '00:00' ? '00:00 (Midnight)' : slotEndTime}</Text>
                        <Icon name="time-outline" size={16} color={Colors.textSecondary} />
                      </TouchableOpacity>
                    </View>
                  </View>

                  {/* Quick Presets */}
                  <View style={styles.presetRow}>
                    <TouchableOpacity
                      style={styles.presetChip}
                      onPress={() => {
                        setSlotStartTime('00:00');
                        setSlotEndTime('00:00');
                      }}
                    >
                      <Text style={styles.presetText}>24 Hours Open</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.presetChip}
                      onPress={() => {
                        setSlotStartTime('06:00');
                        setSlotEndTime('00:00');
                      }}
                    >
                      <Text style={styles.presetText}>6 AM – Midnight</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.presetChip}
                      onPress={() => {
                        setSlotStartTime('08:00');
                        setSlotEndTime('23:00');
                      }}
                    >
                      <Text style={styles.presetText}>8 AM – 11 PM</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>

            {/* ── Pitches & Courts ──────────────────────────────────────────── */}
            <View style={styles.sectionHeaderRow}>
              <View>
                <Text style={styles.sectionTitle}>Pitches & Courts</Text>
                <Text style={styles.sectionSubCount}>{pitches.length} configured</Text>
              </View>
              <TouchableOpacity style={styles.addPitchHeaderBtn} onPress={openAddPitch} activeOpacity={0.8}>
                <Icon name="add" size={16} color="#fff" />
                <Text style={styles.addPitchHeaderText}>Add Pitch</Text>
              </TouchableOpacity>
            </View>

            {pitches.length === 0 ? (
              <View style={styles.emptyPitchesCard}>
                <Icon name="football-outline" size={24} color={Colors.textTertiary} />
                <Text style={styles.emptyPitchesText}>No individual pitches configured yet.</Text>
                <TouchableOpacity style={styles.emptyAddBtn} onPress={openAddPitch}>
                  <Text style={styles.emptyAddBtnText}>+ Add Pitch</Text>
                </TouchableOpacity>
              </View>
            ) : (
              pitches.map((p) => (
                <View key={p.pitchId} style={styles.pitchCard}>
                  <View style={styles.pitchCardTop}>
                    <View style={styles.pitchIconWrap}>
                      <Icon name="football" size={16} color={Colors.primary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.pitchName}>{p.name}</Text>
                      <Text style={styles.pitchMeta}>
                        {p.type || '5-a-side'} · {p.surface || 'Artificial Turf'}
                      </Text>
                    </View>
                    <TouchableOpacity style={styles.editPitchBtn} onPress={() => openEditPitch(p)}>
                      <Icon name="create-outline" size={14} color={Colors.primary} />
                      <Text style={styles.editPitchBtnText}>Edit</Text>
                    </TouchableOpacity>
                  </View>
                  <View style={styles.pitchRates}>
                    <Text style={styles.pitchRateText}>☀️ ৳{p.defaultDayRate ?? dayRate}/hr</Text>
                    <Text style={styles.pitchRateDot}>•</Text>
                    <Text style={styles.pitchRateText}>🌙 ৳{p.defaultNightRate ?? nightRate}/hr</Text>
                  </View>
                </View>
              ))
            )}

            {/* ── 11 Canonical Amenities ────────────────────────────────────── */}
            <Text style={styles.sectionTitle}>
              Amenities & Facilities ({selectedAmenities.size}/{AMENITIES_LIST.length})
            </Text>
            <View style={styles.amenitiesCard}>
              {AMENITIES_LIST.map((item, idx) => {
                const isSelected = selectedAmenities.has(item.key);
                return (
                  <View key={item.key}>
                    <TouchableOpacity
                      style={styles.amenityRow}
                      onPress={() => toggleAmenity(item.key)}
                      activeOpacity={0.7}
                    >
                      <View style={[styles.amenityIconBox, isSelected && styles.amenityIconBoxActive]}>
                        <Icon
                          name={item.icon}
                          size={18}
                          color={isSelected ? Colors.primary : Colors.textTertiary}
                        />
                      </View>
                      <View style={styles.amenityInfo}>
                        <Text style={[styles.amenityTitle, isSelected && styles.amenityTitleActive]}>
                          {item.label}
                        </Text>
                        <Text style={styles.amenityDesc}>{item.description}</Text>
                      </View>
                      <View style={[styles.checkbox, isSelected && styles.checkboxActive]}>
                        {isSelected && <Icon name="checkmark" size={12} color="#fff" />}
                      </View>
                    </TouchableOpacity>
                    {idx < AMENITIES_LIST.length - 1 && <View style={styles.amenityDivider} />}
                  </View>
                );
              })}
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* ── Sticky Save Footer ──────────────────────────────────────────────── */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing[3] }]}>
        <TouchableOpacity
          style={[styles.saveBtn, saving && { opacity: 0.7 }]}
          activeOpacity={0.85}
          onPress={handleSave}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <>
              <Icon name="checkmark-circle" size={20} color="#fff" />
              <Text style={styles.saveBtnText}>Save Ground Details</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* ── Division Selection Modal ────────────────────────────────────────── */}
      <Modal visible={divisionModalOpen} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>Select Division</Text>
              <TouchableOpacity accessibilityRole="button" accessibilityLabel="Close division list" onPress={() => setDivisionModalOpen(false)}>
                <Icon name="close" size={20} color={Colors.textPrimary} />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 350 }}>
              {BD_DIVISIONS_LIST.map((div) => (
                <TouchableOpacity
                  key={div}
                  style={[styles.modalOption, division === div && styles.modalOptionActive]}
                  onPress={() => handleSelectDivision(div)}
                >
                  <Text style={[styles.modalOptionText, division === div && styles.modalOptionTextActive]}>
                    {div}
                  </Text>
                  {division === div && <Icon name="checkmark" size={18} color={Colors.primary} />}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ── District Selection Modal ────────────────────────────────────────── */}
      <Modal visible={districtModalOpen} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>Select District ({division})</Text>
              <TouchableOpacity accessibilityRole="button" accessibilityLabel="Close district list" onPress={() => setDistrictModalOpen(false)}>
                <Icon name="close" size={20} color={Colors.textPrimary} />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 350 }}>
              {(BD_DIVISIONS[division] || []).map((dist) => (
                <TouchableOpacity
                  key={dist}
                  style={[styles.modalOption, district === dist && styles.modalOptionActive]}
                  onPress={() => handleSelectDistrict(dist)}
                >
                  <Text style={[styles.modalOptionText, district === dist && styles.modalOptionTextActive]}>
                    {dist}
                  </Text>
                  {district === dist && <Icon name="checkmark" size={18} color={Colors.primary} />}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ── Start Time Modal ────────────────────────────────────────────────── */}
      <Modal visible={startTimeModalOpen} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>Select Opening Hour</Text>
              <TouchableOpacity accessibilityRole="button" accessibilityLabel="Close start time list" onPress={() => setStartTimeModalOpen(false)}>
                <Icon name="close" size={20} color={Colors.textPrimary} />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 350 }}>
              {TIME_OPTIONS.map((t) => (
                <TouchableOpacity
                  key={`start-${t.value}`}
                  style={[styles.modalOption, slotStartTime === t.value && styles.modalOptionActive]}
                  onPress={() => {
                    setSlotStartTime(t.value);
                    setStartTimeModalOpen(false);
                  }}
                >
                  <Text style={[styles.modalOptionText, slotStartTime === t.value && styles.modalOptionTextActive]}>
                    {t.label}
                  </Text>
                  {slotStartTime === t.value && <Icon name="checkmark" size={18} color={Colors.primary} />}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ── End Time Modal ──────────────────────────────────────────────────── */}
      <Modal visible={endTimeModalOpen} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>Select Closing Hour</Text>
              <TouchableOpacity accessibilityRole="button" accessibilityLabel="Close end time list" onPress={() => setEndTimeModalOpen(false)}>
                <Icon name="close" size={20} color={Colors.textPrimary} />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 350 }}>
              {TIME_OPTIONS.map((t) => (
                <TouchableOpacity
                  key={`end-${t.value}`}
                  style={[styles.modalOption, slotEndTime === t.value && styles.modalOptionActive]}
                  onPress={() => {
                    setSlotEndTime(t.value);
                    setEndTimeModalOpen(false);
                  }}
                >
                  <Text style={[styles.modalOptionText, slotEndTime === t.value && styles.modalOptionTextActive]}>
                    {t.label}
                  </Text>
                  {slotEndTime === t.value && <Icon name="checkmark" size={18} color={Colors.primary} />}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ── Add / Edit Pitch Modal ──────────────────────────────────────────── */}
      <Modal visible={pitchModalOpen} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.pitchModalCard}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>{editingPitch ? 'Edit Pitch' : 'Add New Pitch'}</Text>
              <TouchableOpacity accessibilityRole="button" accessibilityLabel="Close pitch editor" onPress={() => setPitchModalOpen(false)}>
                <Icon name="close" size={20} color={Colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Pitch Name / Label *</Text>
                <View style={styles.inputRow}>
                  <TextInput accessibilityLabel="Pitch name"
                    style={styles.textInput}
                    value={pitchName}
                    onChangeText={setPitchName}
                    placeholder="e.g. Pitch A, Main Court"
                    placeholderTextColor={Colors.textTertiary}
                  />
                </View>
              </View>

              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Match Format</Text>
                <View style={styles.chipRow}>
                  {(['5-a-side', '7-a-side', '11-a-side'] as const).map((fmt) => (
                    <TouchableOpacity
                      key={fmt}
                      style={[styles.chip, pitchType === fmt && styles.chipActive]}
                      onPress={() => setPitchType(fmt)}
                    >
                      <Text style={[styles.chipText, pitchType === fmt && styles.chipTextActive]}>{fmt}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Turf Surface</Text>
                <View style={styles.chipRow}>
                  {(['artificial', 'grass', 'futsal'] as const).map((srf) => (
                    <TouchableOpacity
                      key={srf}
                      style={[styles.chip, pitchSurface === srf && styles.chipActive]}
                      onPress={() => setPitchSurface(srf)}
                    >
                      <Text style={[styles.chipText, pitchSurface === srf && styles.chipTextActive]}>
                        {srf === 'artificial' ? 'Artificial Turf' : srf === 'grass' ? 'Natural Grass' : 'Futsal'}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.rateGrid}>
                <View style={styles.rateCol}>
                  <Text style={styles.fieldLabel}>Day Rate (৳/hr)</Text>
                  <View style={styles.inputRow}>
                    <Text style={styles.currencyPrefix}>৳</Text>
                    <TextInput accessibilityLabel="Day rate (৳ per hour)"
                      style={styles.textInput}
                      value={pitchDayRate}
                      onChangeText={setPitchDayRate}
                      keyboardType="numeric"
                      placeholder="1200"
                      placeholderTextColor={Colors.textTertiary}
                    />
                  </View>
                </View>
                <View style={styles.rateCol}>
                  <Text style={styles.fieldLabel}>Night Rate (৳/hr)</Text>
                  <View style={styles.inputRow}>
                    <Text style={styles.currencyPrefix}>৳</Text>
                    <TextInput accessibilityLabel="Night rate (৳ per hour)"
                      style={styles.textInput}
                      value={pitchNightRate}
                      onChangeText={setPitchNightRate}
                      keyboardType="numeric"
                      placeholder="1800"
                      placeholderTextColor={Colors.textTertiary}
                    />
                  </View>
                </View>
              </View>
            </ScrollView>

            <TouchableOpacity
              style={[styles.modalSubmitBtn, savingPitch && { opacity: 0.7 }]}
              onPress={savePitch}
              disabled={savingPitch}
              activeOpacity={0.85}
            >
              {savingPitch ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.modalSubmitText}>{editingPitch ? 'Update Pitch' : 'Add Pitch'}</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  headerSaveBtn: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: Spacing[3],
    paddingVertical: Spacing[1],
    borderRadius: BorderRadius.lg,
  },
  headerSaveText: {
    fontFamily: Typography.Fonts.bodySemiBold,
    fontSize: Typography.fontSize.sm,
    color: '#fff',
  },

  coverHero: {
    height: 180,
    backgroundColor: Colors.interactive,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing[2],
  },
  coverPlaceholderText: {
    fontFamily: Typography.Fonts.bodyMedium,
    fontSize: Typography.fontSize.sm,
    color: 'rgba(255,255,255,0.7)',
  },
  ratingPill: {
    position: 'absolute',
    top: Spacing[3],
    left: Spacing[4],
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.65)',
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing[3],
    paddingVertical: 4,
  },
  ratingPillText: {
    fontFamily: Typography.Fonts.bodySemiBold,
    fontSize: Typography.fontSize.xs,
    color: '#fff',
  },
  coverBadge: {
    position: 'absolute',
    bottom: Spacing[3],
    right: Spacing[4],
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[1],
    backgroundColor: '#fff',
    borderRadius: BorderRadius.xl,
    paddingHorizontal: Spacing[3],
    paddingVertical: Spacing[2],
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  coverBadgeText: {
    fontFamily: Typography.Fonts.bodySemiBold,
    fontSize: Typography.fontSize.xs,
    color: Colors.primary,
  },
  uploadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  gallerySection: {
    backgroundColor: Colors.card,
    paddingVertical: Spacing[3],
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  galleryHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing[5],
    marginBottom: Spacing[2],
  },
  sectionSubtitle: {
    fontFamily: Typography.Fonts.bodySemiBold,
    fontSize: Typography.fontSize.xs,
    color: Colors.textSecondary,
    letterSpacing: 0.5,
  },
  galleryTip: {
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: Typography.fontSize.xs,
    color: Colors.textTertiary,
  },
  galleryRow: {
    paddingHorizontal: Spacing[5],
    gap: Spacing[3],
  },
  galleryThumbWrap: {
    width: 84,
    height: 64,
    borderRadius: BorderRadius.lg,
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  galleryThumb: {
    width: '100%',
    height: '100%',
  },
  galleryRemoveBtn: {
    position: 'absolute',
    top: 3,
    right: 3,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: 'rgba(0,0,0,0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  galleryAddBtn: {
    width: 84,
    height: 64,
    borderRadius: BorderRadius.lg,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F0FDF4',
    gap: 2,
  },
  galleryAddText: {
    fontFamily: Typography.Fonts.bodyMedium,
    fontSize: 10,
    color: Colors.primary,
  },

  formContainer: {
    paddingHorizontal: Spacing[5],
    paddingTop: Spacing[4],
  },

  sectionTitle: {
    fontFamily: Typography.Fonts.displayBold,
    fontSize: Typography.fontSize.base,
    color: Colors.textPrimary,
    marginBottom: Spacing[2],
    marginTop: Spacing[4],
  },

  statusSegment: {
    flexDirection: 'row',
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    padding: 4,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    gap: Spacing[1],
  },
  statusBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing[3],
    borderRadius: BorderRadius.lg,
    gap: Spacing[2],
  },
  statusBtnActive: {
    backgroundColor: Colors.primary,
  },
  statusBtnInactive: {
    backgroundColor: '#B5581A',
  },
  statusBtnText: {
    fontFamily: Typography.Fonts.bodySemiBold,
    fontSize: Typography.fontSize.xs,
    color: Colors.textSecondary,
  },
  statusBtnTextActive: {
    color: '#fff',
  },
  statusBtnTextInactive: {
    color: '#fff',
  },

  card: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius['2xl'],
    padding: Spacing[4],
    borderWidth: 1,
    borderColor: Colors.borderLight,
    gap: Spacing[3],
  },

  field: {
    gap: Spacing[1],
  },
  fieldLabel: {
    fontFamily: Typography.Fonts.bodyMedium,
    fontSize: Typography.fontSize.sm,
    color: Colors.textSecondary,
  },
  labelCountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  charCount: {
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: Typography.fontSize.xs,
    color: Colors.textTertiary,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.pageBg,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    paddingHorizontal: Spacing[4],
    minHeight: 48,
  },
  textInput: {
    flex: 1,
    fontFamily: Typography.Fonts.bodyMedium,
    fontSize: Typography.fontSize.sm,
    color: Colors.textPrimary,
    paddingVertical: 0,
  },
  textArea: {
    height: 80,
    backgroundColor: Colors.pageBg,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    paddingHorizontal: Spacing[4],
    paddingVertical: Spacing[3],
    textAlignVertical: 'top',
  },

  dropdownRow: {
    flexDirection: 'row',
    gap: Spacing[3],
  },
  selectorBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.pageBg,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    paddingHorizontal: Spacing[4],
    minHeight: 48,
  },
  selectorBtnText: {
    fontFamily: Typography.Fonts.bodyMedium,
    fontSize: Typography.fontSize.sm,
    color: Colors.textPrimary,
  },

  addressPreviewBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
    backgroundColor: '#F0FDF4',
    padding: Spacing[3],
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  addressPreviewText: {
    flex: 1,
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: Typography.fontSize.xs,
    color: Colors.primary,
  },

  gpsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing[1],
  },
  gpsLabel: {
    fontFamily: Typography.Fonts.bodyMedium,
    fontSize: Typography.fontSize.xs,
    color: Colors.textSecondary,
  },
  gpsCoords: {
    fontFamily: Typography.Fonts.bodySemiBold,
    fontSize: Typography.fontSize.xs,
    color: Colors.textPrimary,
    marginTop: 2,
  },
  gpsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[1],
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing[3],
    paddingVertical: Spacing[2],
    borderRadius: BorderRadius.lg,
  },
  gpsBtnText: {
    fontFamily: Typography.Fonts.bodySemiBold,
    fontSize: Typography.fontSize.xs,
    color: '#fff',
  },

  rateGrid: {
    flexDirection: 'row',
    gap: Spacing[3],
  },
  rateCol: {
    flex: 1,
    gap: Spacing[1],
  },
  currencyPrefix: {
    fontFamily: Typography.Fonts.bodySemiBold,
    fontSize: Typography.fontSize.base,
    color: Colors.textSecondary,
    marginRight: Spacing[2],
  },

  policyOption: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing[3], padding: Spacing[3], borderRadius: BorderRadius.lg, borderWidth: 1, borderColor: Colors.borderLight, marginBottom: Spacing[2], minHeight: 56 },
  policyOptionSel: { borderColor: Colors.primary, backgroundColor: Colors.primaryLight },
  policyTitle: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  policySub: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, marginTop: 2, lineHeight: 19 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  switchTitle: {
    fontFamily: Typography.Fonts.bodySemiBold,
    fontSize: Typography.fontSize.sm,
    color: Colors.textPrimary,
  },
  switchSub: {
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: Typography.fontSize.xs,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  hoursContainer: {
    paddingTop: Spacing[2],
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    gap: Spacing[3],
  },
  presetRow: {
    flexDirection: 'row',
    gap: Spacing[2],
    flexWrap: 'wrap',
  },
  presetChip: {
    backgroundColor: Colors.pageBg,
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing[3],
    paddingVertical: Spacing[1],
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  presetText: {
    fontFamily: Typography.Fonts.bodyMedium,
    fontSize: Typography.fontSize.xs,
    color: Colors.textSecondary,
  },

  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing[4],
    marginBottom: Spacing[2],
  },
  sectionSubCount: {
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: Typography.fontSize.xs,
    color: Colors.textSecondary,
  },
  addPitchHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing[3],
    paddingVertical: Spacing[1],
    borderRadius: BorderRadius.lg,
  },
  addPitchHeaderText: {
    fontFamily: Typography.Fonts.bodySemiBold,
    fontSize: Typography.fontSize.xs,
    color: '#fff',
  },

  emptyPitchesCard: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    padding: Spacing[6],
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.borderLight,
    gap: Spacing[2],
  },
  emptyPitchesText: {
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: Typography.fontSize.sm,
    color: Colors.textSecondary,
  },
  emptyAddBtn: {
    paddingHorizontal: Spacing[3],
    paddingVertical: Spacing[1],
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.primaryLight,
  },
  emptyAddBtnText: {
    fontFamily: Typography.Fonts.bodySemiBold,
    fontSize: Typography.fontSize.xs,
    color: Colors.primary,
  },

  pitchCard: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    padding: Spacing[4],
    borderWidth: 1,
    borderColor: Colors.borderLight,
    marginBottom: Spacing[2],
    gap: Spacing[2],
  },
  pitchCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[3],
  },
  pitchIconWrap: {
    width: 32,
    height: 32,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pitchName: {
    fontFamily: Typography.Fonts.bodySemiBold,
    fontSize: Typography.fontSize.sm,
    color: Colors.textPrimary,
  },
  pitchMeta: {
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: Typography.fontSize.xs,
    color: Colors.textSecondary,
    textTransform: 'capitalize',
  },
  editPitchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: Spacing[2],
    paddingVertical: 4,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.primaryLight,
  },
  editPitchBtnText: {
    fontFamily: Typography.Fonts.bodySemiBold,
    fontSize: Typography.fontSize.xs,
    color: Colors.primary,
  },
  pitchRates: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
    paddingTop: Spacing[1],
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  pitchRateText: {
    fontFamily: Typography.Fonts.bodyMedium,
    fontSize: Typography.fontSize.xs,
    color: Colors.textSecondary,
  },
  pitchRateDot: {
    color: Colors.textTertiary,
  },

  amenitiesCard: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius['2xl'],
    borderWidth: 1,
    borderColor: Colors.borderLight,
    overflow: 'hidden',
  },
  amenityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing[4],
  },
  amenityIconBox: {
    width: 38,
    height: 38,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.pageBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing[3],
  },
  amenityIconBoxActive: {
    backgroundColor: Colors.primaryLight,
  },
  amenityInfo: {
    flex: 1,
  },
  amenityTitle: {
    fontFamily: Typography.Fonts.bodySemiBold,
    fontSize: Typography.fontSize.sm,
    color: Colors.textPrimary,
  },
  amenityTitleActive: {
    color: Colors.primary,
  },
  amenityDesc: {
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: Typography.fontSize.xs,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  amenityDivider: {
    height: 1,
    backgroundColor: Colors.borderLight,
    marginLeft: Spacing[4] + 38 + Spacing[3],
  },

  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Colors.card,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    paddingHorizontal: Spacing[5],
    paddingTop: Spacing[3],
  },
  saveBtn: {
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius['2xl'],
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing[2],
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  saveBtnText: {
    fontFamily: Typography.Fonts.displayBold,
    fontSize: Typography.fontSize.base,
    color: '#fff',
  },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: Spacing[5],
  },
  modalCard: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius['2xl'],
    padding: Spacing[4],
    maxHeight: '75%',
  },
  pitchModalCard: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius['2xl'],
    padding: Spacing[4],
    maxHeight: '85%',
    gap: Spacing[3],
  },
  modalHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: Spacing[3],
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
    marginBottom: Spacing[2],
  },
  modalTitle: {
    fontFamily: Typography.Fonts.displayBold,
    fontSize: Typography.fontSize.base,
    color: Colors.textPrimary,
  },
  modalOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing[3],
    paddingHorizontal: Spacing[2],
    borderRadius: BorderRadius.lg,
  },
  modalOptionActive: {
    backgroundColor: Colors.primaryLight,
  },
  modalOptionText: {
    fontFamily: Typography.Fonts.bodyMedium,
    fontSize: Typography.fontSize.sm,
    color: Colors.textPrimary,
  },
  modalOptionTextActive: {
    fontFamily: Typography.Fonts.bodySemiBold,
    color: Colors.primary,
  },

  chipRow: {
    flexDirection: 'row',
    gap: Spacing[2],
    marginTop: Spacing[1],
  },
  chip: {
    flex: 1,
    paddingVertical: Spacing[2],
    backgroundColor: Colors.pageBg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipActive: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  chipText: {
    fontFamily: Typography.Fonts.bodyMedium,
    fontSize: Typography.fontSize.xs,
    color: Colors.textSecondary,
  },
  chipTextActive: {
    fontFamily: Typography.Fonts.bodySemiBold,
    color: Colors.primary,
  },

  modalSubmitBtn: {
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.xl,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing[2],
  },
  modalSubmitText: {
    fontFamily: Typography.Fonts.displayBold,
    fontSize: Typography.fontSize.sm,
    color: '#fff',
  },
});
