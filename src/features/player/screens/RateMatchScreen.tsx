import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TextInput, TouchableOpacity, StyleSheet, Alert, Image } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon, IconName } from '../../../components/ui/Icon';
import { Button } from '../../../components/ui/Button';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { SectionLabel } from '../../../components/ui/SectionLabel';
import { MAX_REVIEW_PHOTOS } from '../../../constants';
import { DataService } from '../../../services/data.service';
import { errorMessage } from '../../../utils/errors';
import type { PickedPhoto } from '../../../utils/photoUpload';
import type { PlayerBookingsScreenProps } from '../../../types/navigation';
import type { Booking } from '../../../types/models';

type Props = PlayerBookingsScreenProps<'RateMatch'>;

const fmtDate = (iso: string) => {
  const d = new Date(iso);
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
};

const CATEGORIES: { key: string; label: string; dimension: string; icon: IconName }[] = [
  { key: 'authenticityRating', label: 'Pitch Quality',  dimension: 'AUTHENTICITY', icon: 'football-outline' },
  { key: 'visibilityRating',   label: 'Lighting',       dimension: 'VISIBILITY',   icon: 'bulb-outline' },
  { key: 'hygieneRating',      label: 'Cleanliness',    dimension: 'HYGIENE',      icon: 'sparkles-outline' },
  { key: 'facilityRating',     label: 'Parking',        dimension: 'FACILITY',     icon: 'car-outline' },
  { key: 'serviceRating',      label: 'Staff Behavior', dimension: 'SERVICE',      icon: 'people-outline' },
];

function StarRow({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <View style={styles.starRow}>
      {[1, 2, 3, 4, 5].map((n) => (
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Rate ${n} out of 5`} accessibilityState={{ selected: n <= value }} key={n} onPress={() => onChange(n)} hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}>
          <Icon name={n <= value ? 'star' : 'star-outline'} size={26} color={n <= value ? '#F5A623' : Colors.border} />
        </TouchableOpacity>
      ))}
    </View>
  );
}

export default function RateMatchScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [ratings, setRatings] = useState<Record<string, number>>(
    Object.fromEntries(CATEGORIES.map((c) => [c.key, 0])),
  );
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [photos, setPhotos] = useState<PickedPhoto[]>([]);

  useEffect(() => {
    DataService.getBookings()
      .then((list: Booking[]) => setBooking(list.find((b) => b.bookingId === route.params.bookingId) ?? null))
      .catch((e) => Alert.alert('Could not load this booking', errorMessage(e, 'Please go back and try again.')));
  }, [route.params.bookingId]);

  const addPhotos = async () => {
    const room = MAX_REVIEW_PHOTOS - photos.length;
    if (room <= 0) return;
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Allow photo access in Settings to add photos to your review.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: room,
        quality: 0.7,
      });
      if (!result.canceled) {
        const picked = result.assets.map((a) => ({ uri: a.uri, mimeType: a.mimeType }));
        setPhotos((cur) => [...cur, ...picked].slice(0, MAX_REVIEW_PHOTOS));
      }
    } catch (e) {
      Alert.alert('Could not open photos', errorMessage(e, 'Please try again.'));
    }
  };

  const submit = () => {
    if (Object.values(ratings).some((v) => v === 0)) {
      Alert.alert('Almost done', 'Please rate every category before submitting.');
      return;
    }
    setSubmitting(true);
    DataService.submitReview({
      bookingId: route.params.bookingId,
      authenticityRating: ratings.authenticityRating,
      visibilityRating: ratings.visibilityRating,
      hygieneRating: ratings.hygieneRating,
      facilityRating: ratings.facilityRating,
      serviceRating: ratings.serviceRating,
      comment,
    }, photos)
      .then(() => navigation.goBack())
      .catch((e) => Alert.alert('Could not submit review', errorMessage(e, 'Please try again.')))
      .finally(() => setSubmitting(false));
  };

  if (!booking) return <View style={styles.screen} />;

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader title="Rate Your Match" onBack={() => navigation.goBack()} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: Spacing[5], paddingBottom: Spacing[10] }}>
        {/* Match summary */}
        <View style={styles.summary}>
          <View style={{ flex: 1 }}>
            <Text style={styles.venueName}>{booking.venueName}</Text>
            <Text style={styles.matchMeta}>{booking.pitchName} · {fmtDate(booking.date)}</Text>
          </View>
          <View style={styles.verified}>
            <Icon name="shield-checkmark" size={13} color={Colors.success} />
            <Text style={styles.verifiedText}>VERIFIED BOOKING</Text>
          </View>
        </View>

        {/* Sub-ratings */}
        <SectionLabel style={styles.section}>Rate Your Experience</SectionLabel>
        <View style={styles.ratingsCard}>
          {CATEGORIES.map((c, i) => (
            <View key={c.key} style={[styles.ratingRow, i < CATEGORIES.length - 1 && styles.ratingRowGap]}>
              <View style={styles.ratingIcon}><Icon name={c.icon} size={18} color={Colors.primary} /></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.ratingLabel}>{c.label}</Text>
                <Text style={styles.ratingDim}>{c.dimension}</Text>
              </View>
              <StarRow value={ratings[c.key]} onChange={(n) => setRatings((r) => ({ ...r, [c.key]: n }))} />
            </View>
          ))}
        </View>

        {/* Comment */}
        <SectionLabel style={styles.section}>Share Your Experience</SectionLabel>
        <TextInput accessibilityLabel="Match feedback"
          value={comment}
          onChangeText={setComment}
          placeholder="How was the match? Tell other players..."
          placeholderTextColor={Colors.textTertiary}
          multiline
          maxLength={1000}
          style={styles.comment}
        />

        {/* Photos */}
        <SectionLabel style={styles.section}>Match Highlights (optional)</SectionLabel>
        <View style={styles.photoRow}>
          {Array.from({ length: MAX_REVIEW_PHOTOS }).map((_, i) =>
            photos[i] ? (
              <View key={photos[i].uri} style={styles.photoTile}>
                <Image source={{ uri: photos[i].uri }} style={styles.photoImg} accessibilityLabel={`Photo ${i + 1} of your review`} />
                <TouchableOpacity
                  style={styles.photoRemove}
                  onPress={() => setPhotos((cur) => cur.filter((_p, j) => j !== i))}
                  accessibilityRole="button"
                  accessibilityLabel={`Remove photo ${i + 1}`}
                >
                  <Icon name="close" size={14} color={Colors.white} />
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                key={`empty-${i}`}
                style={styles.photoTile}
                activeOpacity={0.7}
                onPress={addPhotos}
                accessibilityRole="button"
                accessibilityLabel="Add a photo to your review"
              >
                <Icon name="camera-outline" size={22} color={Colors.textTertiary} />
                <Text style={styles.photoHint}>Add</Text>
              </TouchableOpacity>
            ),
          )}
        </View>
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + Spacing[3] }]}>
        <Button label="Submit Review" size="lg" onPress={submit} loading={submitting} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  summary: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], padding: Spacing[4] },
  venueName: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.lg, color: Colors.textPrimary },
  matchMeta: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, marginTop: 2 },
  verified: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Colors.successLight, borderRadius: BorderRadius.full, paddingHorizontal: Spacing[2.5], paddingVertical: Spacing[1.5] },
  verifiedText: { fontFamily: Typography.Fonts.bodyBold, fontSize: 9, color: Colors.success, letterSpacing: 0.5 },

  section: { marginTop: Spacing[6], marginBottom: Spacing[3] },
  ratingsCard: { backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], padding: Spacing[4] },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing[3] },
  ratingRowGap: { marginBottom: Spacing[4] },
  ratingIcon: { width: 38, height: 38, borderRadius: BorderRadius.lg, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  ratingLabel: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  ratingDim: { fontFamily: Typography.Fonts.bodyBold, fontSize: 9, color: Colors.textTertiary, letterSpacing: 1, marginTop: 1 },
  starRow: { flexDirection: 'row', gap: 3 },

  comment: { backgroundColor: Colors.card, borderRadius: BorderRadius.xl, padding: Spacing[4], minHeight: 110, textAlignVertical: 'top', fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.base, color: Colors.textPrimary },

  photoRow: { flexDirection: 'row', gap: Spacing[3] },
  photoTile: { flex: 1, aspectRatio: 1, borderRadius: BorderRadius.xl, backgroundColor: Colors.card, borderWidth: 1.5, borderColor: Colors.border, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', gap: 4 },
  photoImg: { width: '100%', height: '100%', borderRadius: BorderRadius.xl },
  photoRemove: { position: 'absolute', top: 6, right: 6, width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.65)' },
  photoHint: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.xs, color: Colors.textTertiary },

  bottomBar: { backgroundColor: Colors.card, paddingHorizontal: Spacing[5], paddingTop: Spacing[3], shadowColor: Colors.textPrimary, shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.05, shadowRadius: 16, elevation: 8 },
});
