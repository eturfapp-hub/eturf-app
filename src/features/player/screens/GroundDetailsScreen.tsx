import React, { useState, useEffect } from 'react';
import {
  View, Text, Image, ScrollView, TouchableOpacity, StyleSheet, Dimensions, Share, Linking, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { PlayerHomeScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon, IconName } from '../../../components/ui/Icon';
import { Button } from '../../../components/ui/Button';
import { Avatar } from '../../../components/ui/Avatar';
import { RatingStars } from '../../../components/ui/RatingStars';
import { SectionLabel } from '../../../components/ui/SectionLabel';
import { DataService } from '../../../services/data.service';
import { joinVenueRoom, leaveVenueRoom, onSlotUpdate } from '../../../services/socket';
import type { Venue, Slot as SlotModel, Review as ReviewModel, SlotStatus } from '../../../types/models';
import { AMENITY_LABELS } from '../../../constants';

type Props = PlayerHomeScreenProps<'GroundDetails'>;

const { width } = Dimensions.get('window');
const AMENITY_ICONS: Record<string, IconName> = {
  parking: 'car-outline', washroom: 'man-outline', floodlights: 'bulb-outline',
  water: 'water-outline', changing_room: 'shirt-outline',
};

const DATES = [
  { day: 'Wed', date: 14 }, { day: 'Thu', date: 15 }, { day: 'Fri', date: 16 },
  { day: 'Sat', date: 17 }, { day: 'Sun', date: 18 }, { day: 'Mon', date: 19 },
];

export default function GroundDetailsScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const [venue, setVenue] = useState<Venue | null>(null);
  const [slots, setSlots] = useState<SlotModel[]>([]);
  const [venueReviews, setVenueReviews] = useState<ReviewModel[]>([]);
  const [activeImg, setActiveImg] = useState(0);
  const [dateIdx, setDateIdx] = useState(0);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [fav, setFav] = useState(false);
  const [slotOverrides, setSlotOverrides] = useState<Record<string, SlotStatus>>({});

  const today = new Date();
  const dateStr = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;

  useEffect(() => {
    DataService.getVenue(route.params.venueId)
      .then(({ venue: v, pitches }) => {
        setVenue(v);
        const pitchId = pitches?.[0]?._id ?? pitches?.[0]?.pitchId ?? '';
        if (pitchId) {
          DataService.getSlots(v.venueId ?? v._id, pitchId, dateStr)
            .then((s) => { setSlots(s); if (s.length > 0) setSelectedSlot(s[0].slotId); })
            .catch(() => {});
        }
        DataService.getReviews(v.venueId ?? v._id).then(setVenueReviews).catch(() => {});
      })
      .catch(() => {});
  }, [route.params.venueId]);

  useEffect(() => {
    if (!venue) return;
    joinVenueRoom(venue.venueId ?? (venue as any)._id);
    const unsub = onSlotUpdate(({ slotId, status }) => {
      setSlotOverrides((prev) => ({ ...prev, [slotId]: status as SlotStatus }));
    });
    return () => {
      leaveVenueRoom(venue.venueId ?? (venue as any)._id);
      unsub();
    };
  }, [venue?.venueId ?? (venue as any)?._id]);

  if (!venue) return <View style={styles.screen} />;

  const chosen = slots.find((s) => s.slotId === selectedSlot);

  const onShare = () =>
    Share.share({
      message: `Check out ${venue.name} on Eturf — ${venue.address}. Book your slot now! ⚽`,
    }).catch(() => {});

  const { latitude, longitude } = venue.location;
  const openMaps = () => {
    const label = encodeURIComponent(venue.name);
    const url = Platform.select({
      ios: `maps://?q=${label}&ll=${latitude},${longitude}`,
      default: `geo:${latitude},${longitude}?q=${latitude},${longitude}(${label})`,
    })!;
    Linking.openURL(url).catch(() =>
      Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`).catch(() => {}),
    );
  };
  const openDirections = () =>
    Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`).catch(() => {});

  return (
    <View style={styles.screen}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>
        {/* ── Image carousel ── */}
        <View style={styles.gallery}>
          <ScrollView
            horizontal pagingEnabled showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(e) => setActiveImg(Math.round(e.nativeEvent.contentOffset.x / width))}
          >
            {(venue.gallery ?? venue.images ?? []).map((uri, i) => (
              <Image key={i} source={{ uri }} style={styles.galleryImg} />
            ))}
          </ScrollView>

          <View style={[styles.galleryTop, { top: insets.top + Spacing[2] }]}>
            <TouchableOpacity style={styles.circleBtn} onPress={() => navigation.goBack()}>
              <Icon name="arrow-back" size={22} color={Colors.white} />
            </TouchableOpacity>
            <View style={styles.galleryActions}>
              <TouchableOpacity style={styles.circleBtn} onPress={onShare}><Icon name="share-social-outline" size={20} color={Colors.white} /></TouchableOpacity>
              <TouchableOpacity style={styles.circleBtn} onPress={() => setFav((f) => !f)}>
                <Icon name={fav ? 'heart' : 'heart-outline'} size={20} color={fav ? Colors.error : Colors.white} />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.counter}>
            <Icon name="camera-outline" size={13} color={Colors.white} />
            <Text style={styles.counterText}>{activeImg + 1}/{(venue.gallery ?? venue.images ?? []).length}</Text>
          </View>
        </View>

        {/* ── Body ── */}
        <View style={styles.body}>
          <View style={styles.titleRow}>
            <Text style={styles.title}>{venue.name}</Text>
            <View style={styles.ratingCol}>
              <View style={styles.ratingPill}>
                <Icon name="star" size={13} color={Colors.success} />
                <Text style={styles.ratingText}>{venue.avgRating.toFixed(1)}</Text>
              </View>
              <Text style={styles.reviewsText}>({venue.totalReviews}+ Reviews)</Text>
            </View>
          </View>

          <View style={styles.locRow}>
            <Icon name="location-outline" size={16} color={Colors.primary} />
            <Text style={styles.locLink}>{venue.address}</Text>
          </View>
          <Text style={styles.distance}>{venue.distanceKm} km away</Text>

          {/* Amenities */}
          <SectionLabel style={styles.section}>Amenities</SectionLabel>
          <View style={styles.amenities}>
            {venue.amenities.map((a) => (
              <View key={a} style={styles.amenity}>
                <View style={styles.amenityIcon}>
                  <Icon name={AMENITY_ICONS[a] ?? 'ellipse-outline'} size={20} color={Colors.primary} />
                </View>
                <Text style={styles.amenityLabel}>{AMENITY_LABELS[a]}</Text>
              </View>
            ))}
          </View>

          {/* Date picker */}
          <View style={styles.sectionHeaderRow}>
            <SectionLabel>Select Date</SectionLabel>
            <TouchableOpacity style={styles.monthBtn}>
              <Text style={styles.monthText}>Jun 2026</Text>
              <Icon name="chevron-down" size={14} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dateRow}>
            {DATES.map((d, i) => {
              const sel = i === dateIdx;
              return (
                <TouchableOpacity key={i} onPress={() => setDateIdx(i)} style={[styles.dateCard, sel && styles.dateCardSel]}>
                  <Text style={[styles.dateLabel, sel && styles.dateTextSel]}>{i === 0 ? 'Today' : d.day}</Text>
                  <Text style={[styles.dateNum, sel && styles.dateTextSel]}>{d.date}</Text>
                  <Text style={[styles.dateDay, sel && styles.dateTextSel]}>{d.day}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Slots */}
          <SectionLabel style={styles.section}>Available Slots</SectionLabel>
          <View style={styles.slotGrid}>
            {slots.map((s) => {
              const liveStatus = slotOverrides[s.slotId] ?? s.status;
              const booked = liveStatus === 'booked' || liveStatus === 'reserved';
              const sel = s.slotId === selectedSlot;
              const h = parseInt(s.startTime.split(':')[0], 10);
              const label = `${h > 12 ? h - 12 : h}:00 ${h >= 12 ? 'PM' : 'AM'}`;
              return (
                <TouchableOpacity
                  key={s.slotId}
                  disabled={booked}
                  onPress={() => setSelectedSlot(s.slotId)}
                  style={[styles.slot, booked && styles.slotBooked, sel && styles.slotSel, !booked && !sel && styles.slotAvail]}
                >
                  {sel && <View style={styles.slotCheck}><Icon name="checkmark" size={11} color={Colors.white} /></View>}
                  <Text style={[styles.slotTime, booked && styles.slotMuted, sel && styles.slotTimeSel]}>{label}</Text>
                  <Text style={[styles.slotStatus, booked && styles.slotMuted, sel && styles.slotTimeSel]}>
                    {booked ? 'BOOKED' : sel ? 'SELECTED' : 'AVAILABLE'}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <View style={styles.legend}>
            <Legend color={Colors.interactive} label="Booked" filled />
            <Legend color={Colors.primary} label="Available" />
            <Legend color={Colors.primary} label="Selected" filled />
          </View>

          {/* Location */}
          <SectionLabel style={styles.section}>Location</SectionLabel>
          <TouchableOpacity activeOpacity={0.85} onPress={openMaps} style={styles.map}>
            <Icon name="location" size={26} color={Colors.primary} style={{ marginBottom: Spacing[2] }} />
            <View style={styles.mapBtn}>
              <Icon name="map-outline" size={16} color={Colors.primary} />
              <Text style={styles.mapBtnText}>Open in Google Maps</Text>
            </View>
          </TouchableOpacity>
          <View style={styles.dirRow}>
            <View style={styles.dirLeft}>
              <Icon name="walk-outline" size={15} color={Colors.textSecondary} />
              <Text style={styles.dirText}>15 min from current location</Text>
            </View>
            <TouchableOpacity onPress={openDirections} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Text style={styles.dirLink}>Get Directions</Text>
            </TouchableOpacity>
          </View>

          {/* Reviews */}
          <View style={styles.sectionHeaderRow}>
            <SectionLabel>Reviews ({venue.totalReviews})</SectionLabel>
            <View style={styles.reviewScore}>
              <Icon name="star" size={14} color="#F5A623" />
              <Text style={styles.reviewScoreText}>{venue.avgRating.toFixed(1)}</Text>
            </View>
          </View>
          {venueReviews.length === 0 ? (
            <View style={styles.noReviews}>
              <Icon name="chatbubble-ellipses-outline" size={22} color={Colors.textTertiary} />
              <Text style={styles.noReviewsText}>No reviews yet — be the first to play and rate.</Text>
            </View>
          ) : (
            venueReviews.map((r) => (
              <View key={r.reviewId} style={styles.reviewCard}>
                <View style={styles.reviewHead}>
                  <Avatar name={r.playerName} size={40} />
                  <View style={{ flex: 1, marginLeft: Spacing[3] }}>
                    <Text style={styles.reviewName}>{r.playerName}</Text>
                    <Text style={styles.reviewMeta}>{r.matchType} · {r.matchDate}</Text>
                  </View>
                  <RatingStars value={r.overallRating} size={13} />
                </View>
                <Text style={styles.reviewComment}>{r.comment}</Text>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      {/* ── Sticky book bar ── */}
      <View style={[styles.bookBar, { paddingBottom: Math.max(insets.bottom - Spacing[4], Spacing[3]) }]}>
        <View>
          <Text style={styles.totalLabel}>Total Price</Text>
          <Text style={styles.totalPrice}>৳{(chosen?.price ?? venue.dayRate).toLocaleString()}<Text style={styles.totalUnit}> /1 hour</Text></Text>
        </View>
        <Button
          label="Book Now"
          onPress={() => navigation.navigate('BookingCheckout', {
            venueId: venue.venueId ?? (venue as any)._id,
            pitchId: (chosen as any)?.pitchId ?? '',
            slotId: chosen?.slotId ?? slots[0]?.slotId ?? '',
            date: dateStr,
          })}
          fullWidth={false}
          size="lg"
          rightIcon={<Icon name="arrow-forward" size={18} color={Colors.white} />}
        />
      </View>
    </View>
  );
}

function Legend({ color, label, filled }: { color: string; label: string; filled?: boolean }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { borderColor: color, backgroundColor: filled ? color : 'transparent' }]} />
      <Text style={styles.legendText}>{label}</Text>
    </View>
  );
}

const SLOT_W = (width - Spacing[5] * 2 - Spacing[3] * 2) / 3;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  gallery: { height: 280, backgroundColor: Colors.interactive },
  galleryImg: { width, height: 280 },
  galleryTop: { position: 'absolute', left: Spacing[4], right: Spacing[4], flexDirection: 'row', justifyContent: 'space-between' },
  galleryActions: { flexDirection: 'row', gap: Spacing[2] },
  circleBtn: { width: 40, height: 40, borderRadius: BorderRadius.full, backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center', justifyContent: 'center' },
  counter: { position: 'absolute', bottom: Spacing[10], right: Spacing[4], flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: BorderRadius.md, paddingHorizontal: Spacing[2.5], paddingVertical: Spacing[1] },
  counterText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.xs, color: Colors.white },

  body: { backgroundColor: Colors.pageBg, borderTopLeftRadius: BorderRadius['3xl'], borderTopRightRadius: BorderRadius['3xl'], marginTop: -24, paddingTop: Spacing[6], paddingHorizontal: Spacing[5] },

  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  title: { flex: 1, fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['3xl'], color: Colors.textPrimary, letterSpacing: -0.8, marginRight: Spacing[3] },
  ratingCol: { alignItems: 'flex-end' },
  ratingPill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Colors.successLight, borderRadius: BorderRadius.md, paddingHorizontal: Spacing[2.5], paddingVertical: Spacing[1] },
  ratingText: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.success },
  reviewsText: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.textTertiary, marginTop: 4 },

  locRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: Spacing[3] },
  locLink: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.primary, textDecorationLine: 'underline' },
  distance: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textTertiary, marginTop: 2, marginLeft: 20 },

  section: { marginTop: Spacing[7], marginBottom: Spacing[4] },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: Spacing[7], marginBottom: Spacing[4] },
  monthBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  monthText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.textSecondary },

  amenities: { flexDirection: 'row', justifyContent: 'space-between' },
  amenity: { alignItems: 'center', flex: 1 },
  amenityIcon: { width: 56, height: 56, borderRadius: BorderRadius.full, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing[2] },
  amenityLabel: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.xs, color: Colors.textSecondary },

  dateRow: { gap: Spacing[2], paddingRight: Spacing[4] },
  dateCard: { width: 64, paddingVertical: Spacing[3], borderRadius: BorderRadius.lg, backgroundColor: Colors.card, alignItems: 'center', borderWidth: 1, borderColor: Colors.borderLight },
  dateCardSel: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  dateLabel: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: 10, color: Colors.textTertiary, letterSpacing: 0.5 },
  dateNum: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.xl, color: Colors.textPrimary, marginVertical: 2 },
  dateDay: { fontFamily: Typography.Fonts.bodyRegular, fontSize: 11, color: Colors.textTertiary },
  dateTextSel: { color: Colors.white },

  slotGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing[3] },
  slot: { width: SLOT_W, paddingVertical: Spacing[3], borderRadius: BorderRadius.lg, alignItems: 'center', justifyContent: 'center' },
  slotAvail: { backgroundColor: Colors.card, borderWidth: 1.5, borderColor: Colors.primary },
  slotBooked: { backgroundColor: Colors.sectionBg },
  slotSel: { backgroundColor: Colors.primary },
  slotCheck: { position: 'absolute', top: 6, right: 6, width: 16, height: 16, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center' },
  slotTime: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  slotTimeSel: { color: Colors.white },
  slotStatus: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: 9, color: Colors.primary, letterSpacing: 0.5, marginTop: 2 },
  slotMuted: { color: Colors.textTertiary, textDecorationLine: 'line-through' },

  legend: { flexDirection: 'row', justifyContent: 'center', gap: Spacing[5], marginTop: Spacing[4] },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 11, height: 11, borderRadius: 6, borderWidth: 1.5 },
  legendText: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.textSecondary },

  map: { height: 150, borderRadius: BorderRadius['2xl'], backgroundColor: Colors.sectionBg, alignItems: 'center', justifyContent: 'center' },
  mapBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Colors.card, borderRadius: BorderRadius.full, paddingHorizontal: Spacing[4], paddingVertical: Spacing[2.5], shadowColor: Colors.textPrimary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 10, elevation: 2 },
  mapBtnText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.primary },
  dirRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: Spacing[3] },
  dirLeft: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dirText: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary },
  dirLink: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.primary },

  reviewScore: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  reviewScoreText: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.textPrimary },
  noReviews: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2], backgroundColor: Colors.card, borderRadius: BorderRadius.xl, padding: Spacing[4] },
  noReviewsText: { flex: 1, fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary },
  reviewCard: { backgroundColor: Colors.card, borderRadius: BorderRadius.xl, padding: Spacing[4], marginBottom: Spacing[3] },
  reviewHead: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing[3] },
  reviewName: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  reviewMeta: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.textTertiary, marginTop: 1 },
  reviewComment: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, lineHeight: 20 },

  bookBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: Colors.card, paddingHorizontal: Spacing[5], paddingTop: Spacing[3],
    borderTopLeftRadius: BorderRadius['2xl'], borderTopRightRadius: BorderRadius['2xl'],
    shadowColor: Colors.textPrimary, shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.06, shadowRadius: 16, elevation: 8,
  },
  totalLabel: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.textTertiary },
  totalPrice: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['2xl'], color: Colors.primary },
  totalUnit: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textTertiary },
});
