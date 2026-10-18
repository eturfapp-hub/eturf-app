import React, { useState, useEffect, useMemo } from 'react';
import {
  View, Text, Image, ScrollView, TouchableOpacity, StyleSheet, Dimensions, Share, Linking, Platform, useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import type { PlayerHomeScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon, IconName } from '../../../components/ui/Icon';
import { Button } from '../../../components/ui/Button';
import { Chip } from '../../../components/ui/Chip';
import { Avatar } from '../../../components/ui/Avatar';
import { RatingStars } from '../../../components/ui/RatingStars';
import { SectionLabel } from '../../../components/ui/SectionLabel';
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';
import { DataService } from '../../../services/data.service';
import { joinVenueRoom, leaveVenueRoom, onSlotUpdate } from '../../../services/socket';
import type { Venue, Pitch, Slot as SlotModel, Review as ReviewModel, SlotStatus } from '../../../types/models';
import { AMENITY_LABELS, formatAddress } from '../../../constants';

type Props = PlayerHomeScreenProps<'GroundDetails'>;

const { width } = Dimensions.get('window');

const normalizeAmenityKey = (a: string) =>
  a.toLowerCase().trim().replace(/[\s-]+/g, '_');

const AMENITY_ICONS: Record<string, IconName> = {
  parking: 'car-outline',
  free_parking: 'car-outline',
  washroom: 'water-outline',
  washrooms: 'water-outline',
  floodlights: 'bulb-outline',
  water: 'water-outline',
  drinking_water: 'water-outline',
  changing_room: 'shirt-outline',
  changing_rooms: 'shirt-outline',
  canteen: 'restaurant-outline',
  cafeteria: 'restaurant-outline',
  wifi: 'wifi-outline',
  rooftop_view: 'eye-outline',
  rooftop: 'eye-outline',
  cctv_security: 'shield-checkmark-outline',
  cctv: 'shield-checkmark-outline',
  security: 'shield-checkmark-outline',
  first_aid: 'medkit-outline',
  synthetic_turf: 'football-outline',
};

const amenityIcon = (a: string): IconName => {
  const norm = normalizeAmenityKey(a);
  return AMENITY_ICONS[norm] ?? 'checkmark-circle-outline';
};

const amenityLabel = (a: string) => {
  const norm = normalizeAmenityKey(a);
  return AMENITY_LABELS[norm] ?? a.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
};

function haversineKm(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }) {
  const rad = Math.PI / 180;
  const dLat = (b.latitude - a.latitude) * rad;
  const dLon = (b.longitude - a.longitude) * rad;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(s));
}

// Rough ETA from straight-line distance — no Directions API wired up, so this assumes
// a ~20km/h average city driving speed (Dhaka traffic) rather than showing a fake fixed value.
function estimateTravelEta(distanceKm: number) {
  const minutes = Math.max(1, Math.round((distanceKm / 20) * 60));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remMin = minutes % 60;
  return remMin > 0 ? `${hours}h ${remMin}m` : `${hours}h`;
}

const REVIEWS_PAGE_SIZE = 4;

function next7Days() {
  const now = new Date();
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    return {
      day: d.toLocaleDateString('en-US', { weekday: 'short' }),
      date: d.getDate(),
      month: d.toLocaleDateString('en-US', { month: 'short' }),
      iso: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
    };
  });
}

export default function GroundDetailsScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const [venue, setVenue] = useState<Venue | null>(null);
  const [pitches, setPitches] = useState<Pitch[]>([]);
  const [selectedPitchId, setSelectedPitchId] = useState<string | null>(null);
  const [slots, setSlots] = useState<SlotModel[]>([]);
  const [venueReviews, setVenueReviews] = useState<ReviewModel[]>([]);
  const [reviewPage, setReviewPage] = useState(1);
  const [loadingMoreReviews, setLoadingMoreReviews] = useState(false);
  const [activeImg, setActiveImg] = useState(0);
  const [dateIdx, setDateIdx] = useState(0);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [timeFilter, setTimeFilter] = useState<'all' | 'morning' | 'afternoon' | 'evening'>('all');
  const [fav, setFav] = useState(false);
  const [slotOverrides, setSlotOverrides] = useState<Record<string, SlotStatus>>({});
  const [distanceKm, setDistanceKm] = useState<number | null>(null);

  const dates = useMemo(next7Days, []);
  const dateStr = dates[dateIdx]?.iso ?? dates[0].iso;

  // Responsive slot layout: 3 columns on standard/larger devices, 2 on narrow devices, filling 100% width
  const contentWidth = windowWidth - Spacing[5] * 2;
  const numColumns = contentWidth < 320 ? 2 : 3;
  const slotGap = 10;
  const slotWidth = Math.floor((contentWidth - (numColumns - 1) * slotGap) / numColumns);

  // Time segment slot counts & filter
  const slotCounts = useMemo(() => ({
    all: slots.length,
    morning: slots.filter((s) => parseInt(s.startTime.split(':')[0], 10) < 12).length,
    afternoon: slots.filter((s) => {
      const h = parseInt(s.startTime.split(':')[0], 10);
      return h >= 12 && h < 17;
    }).length,
    evening: slots.filter((s) => parseInt(s.startTime.split(':')[0], 10) >= 17).length,
  }), [slots]);

  const filteredSlots = useMemo(() => {
    if (timeFilter === 'morning') return slots.filter((s) => parseInt(s.startTime.split(':')[0], 10) < 12);
    if (timeFilter === 'afternoon') {
      return slots.filter((s) => {
        const h = parseInt(s.startTime.split(':')[0], 10);
        return h >= 12 && h < 17;
      });
    }
    if (timeFilter === 'evening') return slots.filter((s) => parseInt(s.startTime.split(':')[0], 10) >= 17);
    return slots;
  }, [slots, timeFilter]);

  useEffect(() => {
    DataService.getVenue(route.params.venueId)
      .then(({ venue: v, pitches: p }) => {
        setVenue(v);
        setPitches(p);
        setSelectedPitchId(p[0]?.pitchId ?? null);
        setFav(!!v.isFavorited);
      })
      .catch(() => {});
    setReviewPage(1);
    DataService.getReviews(route.params.venueId, 1, REVIEWS_PAGE_SIZE).then(setVenueReviews).catch(() => {});
  }, [route.params.venueId]);

  const loadMoreReviews = () => {
    if (loadingMoreReviews) return;
    setLoadingMoreReviews(true);
    const nextPage = reviewPage + 1;
    DataService.getReviews(route.params.venueId, nextPage, REVIEWS_PAGE_SIZE)
      .then((more: ReviewModel[]) => {
        setVenueReviews((prev) => {
          const seen = new Set(prev.map((r) => r.reviewId));
          return [...prev, ...more.filter((r) => !seen.has(r.reviewId))];
        });
        setReviewPage(nextPage);
      })
      .catch(() => {})
      .finally(() => setLoadingMoreReviews(false));
  };

  // Re-fetch slots whenever the player switches pitch (each pitch has its own slot grid/pricing) or date.
  useEffect(() => {
    if (!venue || !selectedPitchId) return;
    DataService.getSlots(venue.venueId, selectedPitchId, dateStr)
      .then((s) => setSlots(s))
      .catch(() => {});
  }, [venue?.venueId, selectedPitchId, dateStr]);

  useEffect(() => {
    setSelectedSlot(slots.find((s) => s.status === 'available')?.slotId ?? slots[0]?.slotId ?? null);
  }, [slots]);

  useEffect(() => {
    if (!venue) return;
    joinVenueRoom(venue.venueId);
    const unsub = onSlotUpdate(({ slotId, status }) => {
      setSlotOverrides((prev) => ({ ...prev, [slotId]: status as SlotStatus }));
    });
    return () => {
      leaveVenueRoom(venue.venueId);
      unsub();
    };
  }, [venue?.venueId]);

  // Distance uses the device's current location — the backend only computes distanceKm
  // when lat/lng query params are sent, which this screen doesn't have a reason to plumb through.
  useEffect(() => {
    if (!venue) return;
    (async () => {
      try {
        let { status } = await Location.getForegroundPermissionsAsync();
        if (status !== 'granted') {
          ({ status } = await Location.requestForegroundPermissionsAsync());
        }
        if (status !== 'granted') return;
        const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        setDistanceKm(haversineKm({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }, venue.location));
      } catch {
        // Simulator / GPS unavailable — just hide the distance row below.
      }
    })();
  }, [venue?.venueId]);

  if (!venue) {
    return (
      <View style={styles.screen}>
        <LoadingSpinner fullScreen message="Loading ground details..." />
      </View>
    );
  }

  const selectedPitch = pitches.find((p) => p.pitchId === selectedPitchId);
  const dayRate = selectedPitch?.defaultDayRate ?? venue.dayRate;
  const nightRate = selectedPitch?.defaultNightRate ?? venue.nightRate;
  const chosen = slots.find((s) => s.slotId === selectedSlot);

  const onShare = () => {
    const shareUrl = `https://eturf.app/v/${venue.venueId}`;
    Share.share({
      message: `Check out ${venue.name} on Eturf — ${venue.address}. Book your slot now! ⚽\n${shareUrl}`,
      url: shareUrl, // iOS-only: shows a rich link preview alongside the message
    }).catch(() => {});
  };

  const toggleFavorite = () => {
    const next = !fav;
    setFav(next);
    (next ? DataService.addFavorite(venue.venueId) : DataService.removeFavorite(venue.venueId)).catch(() =>
      setFav(!next),
    );
  };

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
              <TouchableOpacity style={styles.circleBtn} onPress={toggleFavorite}>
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
            <Text style={styles.locLink}>{formatAddress(venue.address)}</Text>
          </View>
          {distanceKm !== null && (
            <Text style={styles.distance}>
              {distanceKm > 1000 ? `${Math.round(distanceKm).toLocaleString()} km away` : `${distanceKm.toFixed(1)} km away`}
            </Text>
          )}

          {/* Amenities */}
          <SectionLabel style={styles.section}>Amenities</SectionLabel>
          <View style={styles.amenities}>
            {venue.amenities.map((a) => (
              <View key={a} style={styles.amenity}>
                <View style={styles.amenityIcon}>
                  <Icon name={amenityIcon(a)} size={20} color={Colors.primary} />
                </View>
                <Text style={styles.amenityLabel} numberOfLines={2}>{amenityLabel(a)}</Text>
              </View>
            ))}
          </View>

          {/* Pitch picker */}
          <SectionLabel style={styles.section}>Select Pitch</SectionLabel>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pitchRow}>
            {pitches.map((p) => {
              const sel = p.pitchId === selectedPitchId;
              return (
                <TouchableOpacity
                  key={p.pitchId}
                  onPress={() => setSelectedPitchId(p.pitchId)}
                  style={[styles.pitchCard, sel && styles.pitchCardSel]}
                >
                  <Text style={[styles.pitchName, sel && styles.dateTextSel]}>{p.name}</Text>
                  <Text style={[styles.pitchType, sel && styles.dateTextSel]}>{p.type} · {p.surface}</Text>
                  <View style={styles.pitchRatesRow}>
                    <Text style={[styles.pitchRateDay, sel && styles.dateTextSel]}>☀️ ৳{p.defaultDayRate.toLocaleString()}</Text>
                    <Text style={[styles.pitchRateSep, sel && styles.dateTextSel]}>·</Text>
                    <Text style={[styles.pitchRateNight, sel && styles.dateTextSel]}>🌙 ৳{p.defaultNightRate.toLocaleString()}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Date picker */}
          <View style={styles.sectionHeaderRow}>
            <SectionLabel>Select Date</SectionLabel>
            <View style={styles.monthBtn}>
              <Text style={styles.monthText}>{new Date(dateStr).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}</Text>
            </View>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dateRow}>
            {dates.map((d, i) => {
              const sel = i === dateIdx;
              return (
                <TouchableOpacity key={i} onPress={() => setDateIdx(i)} style={[styles.dateCard, sel && styles.dateCardSel]}>
                  <Text style={[styles.dateLabel, sel && styles.dateTextSel]}>{i === 0 ? 'Today' : d.day}</Text>
                  <Text style={[styles.dateNum, sel && styles.dateTextSel]}>{d.date}</Text>
                  <Text style={[styles.dateDay, sel && styles.dateTextSel]}>{d.month}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Day & Night Rate Comparison Banner */}
          <View style={styles.rateCard}>
            <View style={styles.rateCol}>
              <View style={styles.rateBadgeDay}>
                <Text style={styles.rateBadgeDayText}>☀️ DAY (LIGHT)</Text>
              </View>
              <Text style={styles.ratePrice}>৳{dayRate.toLocaleString()}<Text style={styles.ratePriceUnit}>/hr</Text></Text>
              <Text style={styles.rateTimeWindow}>6:00 AM – 6:00 PM</Text>
            </View>
            <View style={styles.rateColDivider} />
            <View style={styles.rateCol}>
              <View style={styles.rateBadgeNight}>
                <Text style={styles.rateBadgeNightText}>🌙 NIGHT (FLOODLIGHTS)</Text>
              </View>
              <Text style={styles.ratePrice}>৳{nightRate.toLocaleString()}<Text style={styles.ratePriceUnit}>/hr</Text></Text>
              <Text style={styles.rateTimeWindow}>6:00 PM – 12:00 AM</Text>
            </View>
          </View>

          {/* Slots */}
          <View style={styles.sectionHeaderRow}>
            <SectionLabel>Available Slots</SectionLabel>
            <Text style={styles.slotSummaryText}>
              {slots.filter((s) => (slotOverrides[s.slotId] ?? s.status) === 'available').length} free
            </Text>
          </View>

          {/* Time of day tabs */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.timeTabs}>
            <Chip
              label={`All (${slotCounts.all})`}
              active={timeFilter === 'all'}
              onPress={() => setTimeFilter('all')}
              style={styles.timeTab}
            />
            {slotCounts.morning > 0 && (
              <Chip
                label={`Morning (${slotCounts.morning})`}
                active={timeFilter === 'morning'}
                onPress={() => setTimeFilter('morning')}
                style={styles.timeTab}
              />
            )}
            {slotCounts.afternoon > 0 && (
              <Chip
                label={`Afternoon (${slotCounts.afternoon})`}
                active={timeFilter === 'afternoon'}
                onPress={() => setTimeFilter('afternoon')}
                style={styles.timeTab}
              />
            )}
            {slotCounts.evening > 0 && (
              <Chip
                label={`Evening (${slotCounts.evening})`}
                active={timeFilter === 'evening'}
                onPress={() => setTimeFilter('evening')}
                style={styles.timeTab}
              />
            )}
          </ScrollView>

          <View style={[styles.slotGrid, { gap: slotGap }]}>
            {filteredSlots.map((s) => {
              const liveStatus = slotOverrides[s.slotId] ?? s.status;
              const booked = liveStatus === 'booked' || liveStatus === 'reserved';
              const sel = s.slotId === selectedSlot;
              const h = parseInt(s.startTime.split(':')[0], 10);
              const label = `${h > 12 ? h - 12 : h}:00 ${h >= 12 ? 'PM' : 'AM'}`;
              const isNight = h >= 18;
              return (
                <TouchableOpacity
                  key={s.slotId}
                  disabled={booked}
                  onPress={() => setSelectedSlot(s.slotId)}
                  activeOpacity={0.8}
                  style={[
                    styles.slot,
                    { width: slotWidth },
                    booked && styles.slotBooked,
                    sel && styles.slotSel,
                    !booked && !sel && (isNight ? styles.slotAvailNight : styles.slotAvailDay),
                  ]}
                >
                  {sel && (
                    <View style={styles.slotCheck}>
                      <Icon name="checkmark" size={10} color={Colors.white} />
                    </View>
                  )}
                  <View style={[styles.slotTierPill, isNight ? styles.slotTierNight : styles.slotTierDay, sel && styles.slotTierSel]}>
                    <Text style={[styles.slotTierText, isNight ? styles.slotTierTextNight : styles.slotTierTextDay, sel && styles.dateTextSel]}>
                      {isNight ? '🌙 Night' : '☀️ Day'}
                    </Text>
                  </View>
                  <Text style={[styles.slotTime, booked && styles.slotMuted, sel && styles.slotTimeSel]}>{label}</Text>
                  <Text style={[styles.slotPrice, booked && styles.slotMuted, sel && styles.slotPriceSel, !booked && !sel && (isNight ? styles.slotPriceNight : styles.slotPriceDay)]}>
                    {booked ? 'Booked' : `৳${s.price.toLocaleString()}`}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {filteredSlots.length === 0 && (
            <View style={styles.emptySlots}>
              <Text style={styles.emptySlotsText}>No slots match this time category.</Text>
            </View>
          )}

          <View style={styles.legend}>
            <Legend color={Colors.interactive} label="Booked" filled />
            <Legend color={Colors.primary} label="Available" />
            <Legend color={Colors.primary} label="Selected" filled />
          </View>

          <View style={styles.rateLegendBar}>
            <Text style={styles.rateLegendText}>
              <Text style={{ fontFamily: Typography.Fonts.bodyBold, color: '#B45309' }}>☀️ Day Rate: </Text>৳{dayRate.toLocaleString()}/hr (before 6 PM)
              {'  •  '}
              <Text style={{ fontFamily: Typography.Fonts.bodyBold, color: '#4338CA' }}>🌙 Night Rate: </Text>৳{nightRate.toLocaleString()}/hr (6 PM onwards)
            </Text>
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
            {distanceKm !== null ? (
              <View style={styles.dirLeft}>
                <Icon name="car-outline" size={15} color={Colors.textSecondary} />
                <Text style={styles.dirText}>
                  {distanceKm > 500
                    ? `${Math.round(distanceKm).toLocaleString()} km from current location`
                    : `~${estimateTravelEta(distanceKm)} from current location`}
                </Text>
              </View>
            ) : (
              <View />
            )}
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
          {venueReviews.length < venue.totalReviews && (
            <Button
              label={loadingMoreReviews ? 'Loading…' : 'See More Reviews'}
              onPress={loadMoreReviews}
              loading={loadingMoreReviews}
              variant="secondary"
              size="sm"
              style={styles.seeMoreBtn}
            />
          )}
        </View>
      </ScrollView>

      {/* ── Sticky book bar ── */}
      <View style={[styles.bookBar, { paddingBottom: Math.max(insets.bottom - Spacing[4], Spacing[3]) }]}>
        <View>
          <Text style={styles.totalLabel}>Total Price</Text>
          <Text style={styles.totalPrice}>৳{(chosen?.price ?? selectedPitch?.defaultDayRate ?? venue.dayRate).toLocaleString()}<Text style={styles.totalUnit}> /1 hour</Text></Text>
        </View>
        <Button
          label="Book Now"
          onPress={() => navigation.navigate('BookingCheckout', {
            venueId: venue.venueId,
            pitchId: selectedPitchId ?? '',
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

const AMENITY_W = (width - Spacing[5] * 2 - Spacing[4] * 3) / 4;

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

  amenities: { flexDirection: 'row', flexWrap: 'wrap', rowGap: Spacing[4] },
  amenity: { alignItems: 'center', width: AMENITY_W },
  amenityIcon: { width: 56, height: 56, borderRadius: BorderRadius.full, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing[2] },
  amenityLabel: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.xs, color: Colors.textSecondary, textAlign: 'center' },

  pitchRow: { gap: Spacing[3], paddingRight: Spacing[4] },
  pitchCard: { minWidth: 130, paddingVertical: Spacing[3], paddingHorizontal: Spacing[4], borderRadius: BorderRadius.lg, backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.borderLight },
  pitchCardSel: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  pitchName: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.textPrimary },
  pitchType: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.textTertiary, marginTop: 2, textTransform: 'capitalize' },
  pitchPrice: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.primary, marginTop: Spacing[2] },
  pitchRatesRow: { flexDirection: 'row', alignItems: 'center', marginTop: Spacing[1.5], gap: 3 },
  pitchRateDay: { fontFamily: Typography.Fonts.bodyBold, fontSize: 11, color: '#D97706' },
  pitchRateSep: { fontSize: 9, color: Colors.textTertiary },
  pitchRateNight: { fontFamily: Typography.Fonts.bodyBold, fontSize: 11, color: '#4F46E5' },

  rateCard: {
    flexDirection: 'row',
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    padding: Spacing[3],
    borderWidth: 1,
    borderColor: Colors.borderLight,
    marginTop: Spacing[4],
    marginBottom: Spacing[2],
  },
  rateCol: { flex: 1, alignItems: 'center' },
  rateColDivider: { width: 1, backgroundColor: Colors.borderLight, marginHorizontal: Spacing[2] },
  rateBadgeDay: { backgroundColor: '#FEF3C7', paddingHorizontal: Spacing[2.5], paddingVertical: 2, borderRadius: BorderRadius.full, marginBottom: 4 },
  rateBadgeDayText: { fontFamily: Typography.Fonts.bodyBold, fontSize: 10, color: '#92400E' },
  rateBadgeNight: { backgroundColor: '#EDE9FE', paddingHorizontal: Spacing[2.5], paddingVertical: 2, borderRadius: BorderRadius.full, marginBottom: 4 },
  rateBadgeNightText: { fontFamily: Typography.Fonts.bodyBold, fontSize: 10, color: '#4338CA' },
  ratePrice: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  ratePriceUnit: { fontFamily: Typography.Fonts.bodyRegular, fontSize: 10, color: Colors.textTertiary },
  rateTimeWindow: { fontFamily: Typography.Fonts.bodyRegular, fontSize: 11, color: Colors.textSecondary, marginTop: 2 },

  dateRow: { gap: Spacing[2], paddingRight: Spacing[4] },
  dateCard: { width: 64, paddingVertical: Spacing[3], borderRadius: BorderRadius.lg, backgroundColor: Colors.card, alignItems: 'center', borderWidth: 1, borderColor: Colors.borderLight },
  dateCardSel: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  dateLabel: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: 10, color: Colors.textTertiary, letterSpacing: 0.5 },
  dateNum: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.xl, color: Colors.textPrimary, marginVertical: 2 },
  dateDay: { fontFamily: Typography.Fonts.bodyRegular, fontSize: 11, color: Colors.textTertiary },
  dateTextSel: { color: Colors.white },

  timeTabs: { paddingBottom: Spacing[3], paddingRight: Spacing[4] },
  timeTab: { marginRight: Spacing[2] },
  slotGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  slot: {
    paddingVertical: Spacing[2],
    paddingHorizontal: Spacing[1.5],
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 58,
  },
  slotAvail: { backgroundColor: Colors.card, borderWidth: 1.5, borderColor: Colors.primary },
  slotAvailDay: { backgroundColor: Colors.card, borderWidth: 1.5, borderColor: '#F59E0B' },
  slotAvailNight: { backgroundColor: Colors.card, borderWidth: 1.5, borderColor: '#6366F1' },
  slotBooked: { backgroundColor: Colors.sectionBg, opacity: 0.65 },
  slotSel: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  slotCheck: {
    position: 'absolute', top: 4, right: 4, width: 14, height: 14, borderRadius: 7,
    backgroundColor: 'rgba(255,255,255,0.3)', alignItems: 'center', justifyContent: 'center',
  },
  slotTierPill: { paddingHorizontal: 5, paddingVertical: 1, borderRadius: BorderRadius.full, marginBottom: 2 },
  slotTierDay: { backgroundColor: '#FEF3C7' },
  slotTierNight: { backgroundColor: '#EDE9FE' },
  slotTierSel: { backgroundColor: 'rgba(255,255,255,0.25)' },
  slotTierText: { fontFamily: Typography.Fonts.bodyBold, fontSize: 9 },
  slotTierTextDay: { color: '#B45309' },
  slotTierTextNight: { color: '#4338CA' },
  slotTime: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.textPrimary },
  slotTimeSel: { color: Colors.white },
  slotPrice: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: 11, color: Colors.primary, marginTop: 1 },
  slotPriceDay: { color: '#B45309' },
  slotPriceNight: { color: '#4338CA' },
  slotPriceSel: { color: 'rgba(255,255,255,0.9)' },
  slotMuted: { color: Colors.textTertiary },
  slotSummaryText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.success },
  emptySlots: { paddingVertical: Spacing[6], alignItems: 'center' },
  emptySlotsText: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textTertiary },

  legend: { flexDirection: 'row', justifyContent: 'center', gap: Spacing[5], marginTop: Spacing[4] },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 11, height: 11, borderRadius: 6, borderWidth: 1.5 },
  legendText: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.textSecondary },

  rateLegendBar: {
    marginTop: Spacing[3],
    backgroundColor: Colors.sectionBg,
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing[2.5],
    paddingHorizontal: Spacing[3],
    alignItems: 'center',
  },
  rateLegendText: {
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: Typography.fontSize.xs,
    color: Colors.textSecondary,
    textAlign: 'center',
  },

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
  seeMoreBtn: { marginTop: Spacing[2] },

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
