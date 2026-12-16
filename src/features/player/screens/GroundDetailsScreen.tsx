import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Share,
  Linking,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';
import type { PlayerHomeScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon, IconName } from '../../../components/ui/Icon';
import { Button } from '../../../components/ui/Button';
import { Avatar } from '../../../components/ui/Avatar';
import { RatingStars } from '../../../components/ui/RatingStars';
import { SectionLabel } from '../../../components/ui/SectionLabel';
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';
import { AuthGateModal } from '../../../components/shared/AuthGateModal';
import { DataService } from '../../../services/data.service';
import { ErrorState } from '../../../components/shared/ErrorState';
import { ReviewPhotos } from '../../../components/shared/ReviewPhotos';
import { errorMessage } from '../../../utils/errors';
import { joinVenueRoom, leaveVenueRoom, onSlotUpdate } from '../../../services/socket';
import { useAuthStore } from '../../../store/authStore';
import type { Venue, Pitch, Slot as SlotModel, Review as ReviewModel, SlotStatus } from '../../../types/models';
import { AMENITY_LABELS, formatAddress } from '../../../constants';

type Props = PlayerHomeScreenProps<'GroundDetails'>;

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

function estimateTravelEta(distanceKm: number) {
  const minutes = Math.max(1, Math.round((distanceKm / 20) * 60));
  if (minutes < 60) return `${minutes} mins`;
  const hours = Math.floor(minutes / 60);
  const remMin = minutes % 60;
  return remMin > 0 ? `${hours}h ${remMin}m` : `${hours}h`;
}

function formatSlotTime(startTime: string): string {
  const h = parseInt(startTime.split(':')[0], 10);
  const hour12 = h > 12 ? h - 12 : h === 0 ? 12 : h;
  const ampm = h >= 12 ? 'PM' : 'AM';
  return `${hour12}:00 ${ampm}`;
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
  const { isLoggedIn } = useAuthStore();
  const [venue, setVenue] = useState<Venue | null>(null);
  const [pitches, setPitches] = useState<Pitch[]>([]);
  const [selectedPitchId, setSelectedPitchId] = useState<string | null>(null);
  const [slots, setSlots] = useState<SlotModel[]>([]);
  const [venueReviews, setVenueReviews] = useState<ReviewModel[]>([]);
  const [venueError, setVenueError] = useState<string | null>(null);
  const [reviewsError, setReviewsError] = useState<string | null>(null);
  const [slotsError, setSlotsError] = useState<string | null>(null);
  const [reviewPage, setReviewPage] = useState(1);
  const [loadingMoreReviews, setLoadingMoreReviews] = useState(false);
  const [activeImg, setActiveImg] = useState(0);
  const [dateIdx, setDateIdx] = useState(0);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [fav, setFav] = useState(false);
  const [authModalVisible, setAuthModalVisible] = useState(false);
  const [slotOverrides, setSlotOverrides] = useState<Record<string, SlotStatus>>({});
  const [distanceKm, setDistanceKm] = useState<number | null>(null);

  // Auto-scroll gallery refs
  const galleryScrollRef = useRef<ScrollView>(null);
  const isUserInteractingRef = useRef(false);
  const activeImgRef = useRef(0);

  const dates = useMemo(next7Days, []);
  const dateStr = dates[dateIdx]?.iso ?? dates[0].iso;

  // Responsive slot layout: 3 columns with balanced gap
  const contentWidth = windowWidth - Spacing[5] * 2;
  const numColumns = contentWidth < 320 ? 2 : 3;
  const slotGap = 8;
  const slotWidth = Math.floor((contentWidth - (numColumns - 1) * slotGap) / numColumns);

  const loadReviews = () => {
    setReviewsError(null);
    setReviewPage(1);
    DataService.getReviews(route.params.venueId, 1, REVIEWS_PAGE_SIZE)
      .then(setVenueReviews)
      .catch((e) => setReviewsError(errorMessage(e, 'Could not load reviews.')));
  };

  const loadVenue = () => {
    setVenueError(null);
    DataService.getVenue(route.params.venueId)
      .then(({ venue: v, pitches: p }) => {
        setVenue(v);
        setPitches(p);
        setSelectedPitchId(p[0]?.pitchId ?? null);
        setFav(!!v.isFavorited);
      })
      .catch((e) => setVenueError(errorMessage(e, 'Could not load this ground.')));
    loadReviews();
  };

  useEffect(() => {
    loadVenue();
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
      .catch((e) => Alert.alert('Could not load more reviews', errorMessage(e, 'Please try again.')))
      .finally(() => setLoadingMoreReviews(false));
  };

  // Re-fetch slots whenever pitch or date changes
  useEffect(() => {
    if (!venue || !selectedPitchId) return;
    setSlotsError(null);
    DataService.getSlots(venue.venueId, selectedPitchId, dateStr)
      .then((s) => setSlots(s))
      .catch((e) => { setSlots([]); setSlotsError(errorMessage(e, 'Could not load slots for this date.')); });
  }, [venue?.venueId, selectedPitchId, dateStr]);

  // Automatically select the first genuinely available slot
  useEffect(() => {
    const firstAvailable = slots.find((s) => (slotOverrides[s.slotId] ?? s.status) === 'available');
    setSelectedSlot(firstAvailable ? firstAvailable.slotId : null);
  }, [slots, slotOverrides]);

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
        // Location optional
      }
    })();
  }, [venue?.venueId]);

  const galleryImages = (venue?.gallery && venue.gallery.length > 0)
    ? venue.gallery
    : (venue?.images && venue.images.length > 0)
      ? venue.images
      : ['https://images.unsplash.com/photo-1529900240041-dd2a1c676f18?auto=format&fit=crop&w=800&q=80'];

  // Keep activeImgRef in sync
  useEffect(() => {
    activeImgRef.current = activeImg;
  }, [activeImg]);

  // Gallery Auto-Scroll Engine
  useEffect(() => {
    if (galleryImages.length <= 1) return;

    const interval = setInterval(() => {
      if (isUserInteractingRef.current) return;
      const nextIndex = (activeImgRef.current + 1) % galleryImages.length;
      galleryScrollRef.current?.scrollTo({
        x: nextIndex * windowWidth,
        animated: true,
      });
      setActiveImg(nextIndex);
    }, 3800);

    return () => clearInterval(interval);
  }, [galleryImages.length, windowWidth]);

  if (!venue) {
    return (
      <View style={styles.screen}>
        {venueError ? (
          <View style={{ flex: 1, justifyContent: 'center' }}>
            <ErrorState message={venueError} onRetry={loadVenue} />
          </View>
        ) : (
          <LoadingSpinner fullScreen message="Loading ground details..." />
        )}
      </View>
    );
  }

  const selectedPitch = pitches.find((p) => p.pitchId === selectedPitchId) ?? pitches[0];
  const chosen = slots.find((s) => s.slotId === selectedSlot);
  const chosenStatus = chosen ? (slotOverrides[chosen.slotId] ?? chosen.status) : null;
  const isChosenAvailable = chosenStatus === 'available';

  const onShare = () => {
    const shareUrl = `https://eturf.app/v/${venue.venueId}`;
    Share.share({
      message: `Check out ${venue.name} on Eturf — ${venue.address}. Book your slot now! ⚽\n${shareUrl}`,
      url: shareUrl,
    }).catch(() => {});
  };

  const toggleFavorite = () => {
    if (!isLoggedIn) {
      setAuthModalVisible(true);
      return;
    }

    const next = !fav;
    setFav(next);
    (next ? DataService.addFavorite(venue.venueId) : DataService.removeFavorite(venue.venueId)).catch((e) => {
      setFav(!next);
      Alert.alert('Could not update favorites', errorMessage(e, 'Please try again.'));
    });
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

  const availableSlotsCount = slots.filter((s) => (slotOverrides[s.slotId] ?? s.status) === 'available').length;

  return (
    <View style={styles.screen}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 110 }}>
        {/* ── Redesigned Gallery Header with Auto-Scroll ── */}
        <View style={styles.gallery}>
          <ScrollView
            ref={galleryScrollRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onScrollBeginDrag={() => {
              isUserInteractingRef.current = true;
            }}
            onScrollEndDrag={() => {
              setTimeout(() => {
                isUserInteractingRef.current = false;
              }, 2000);
            }}
            onMomentumScrollEnd={(e) => {
              const idx = Math.round(e.nativeEvent.contentOffset.x / windowWidth);
              setActiveImg(idx);
              setTimeout(() => {
                isUserInteractingRef.current = false;
              }, 1500);
            }}
          >
            {galleryImages.map((uri, i) => (
              <Image key={i} source={{ uri }} style={[styles.galleryImg, { width: windowWidth }]} resizeMode="cover" />
            ))}
          </ScrollView>

          {/* Gradients for text & button clarity */}
          <LinearGradient
            colors={['rgba(0,0,0,0.55)', 'transparent']}
            style={[styles.galleryTopGradient, { height: insets.top + 60 }]}
            pointerEvents="none"
          />
          <LinearGradient
            colors={['transparent', 'rgba(0,0,0,0.6)']}
            style={styles.galleryBottomGradient}
            pointerEvents="none"
          />

          {/* Top navigation actions */}
          <View style={[styles.galleryTop, { top: insets.top + Spacing[2] }]}>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Go back" style={styles.circleBtn} onPress={() => navigation.goBack()} activeOpacity={0.8}>
              <Icon name="arrow-back" size={22} color={Colors.white} />
            </TouchableOpacity>
            <View style={styles.galleryActions}>
              <TouchableOpacity accessibilityRole="button" accessibilityLabel="Share this ground" style={styles.circleBtn} onPress={onShare} activeOpacity={0.8}>
                <Icon name="share-social-outline" size={20} color={Colors.white} />
              </TouchableOpacity>
              <TouchableOpacity accessibilityRole="button" accessibilityLabel={fav ? 'Remove from favourites' : 'Save to favourites'}
                style={[styles.circleBtn, fav && styles.circleBtnSaved]}
                onPress={toggleFavorite}
                activeOpacity={0.8}
              >
                <Icon
                  name={fav ? 'bookmark' : 'bookmark-outline'}
                  size={20}
                  color={fav ? '#4ADE80' : Colors.white}
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Bottom Bar: Animated Dots & Photo Counter */}
          <View style={styles.galleryBottomBar}>
            {galleryImages.length > 1 && (
              <View style={styles.dotsRow}>
                {galleryImages.map((_, i) => (
                  <View
                    key={i}
                    style={[
                      styles.dotIndicator,
                      i === activeImg ? styles.dotIndicatorActive : styles.dotIndicatorInactive,
                    ]}
                  />
                ))}
              </View>
            )}
            <View style={styles.counter}>
              <Icon name="camera-outline" size={12} color={Colors.white} />
              <Text style={styles.counterText}>
                {activeImg + 1}/{galleryImages.length}
              </Text>
            </View>
          </View>
        </View>

        {/* ── Content Body ── */}
        <View style={styles.body}>
          {/* Ground Name & Quick Stats */}
          <View style={styles.titleRow}>
            <View style={{ flex: 1, marginRight: Spacing[2] }}>
              <Text style={styles.title}>{venue.name}</Text>
              {pitches.length === 1 && (
                <Text style={styles.pitchSubtitle}>
                  {pitches[0].name} · {pitches[0].type} · {pitches[0].surface}
                </Text>
              )}
            </View>
            <View style={styles.ratingBadge}>
              <Icon name="star" size={14} color="#F59E0B" />
              <Text style={styles.ratingText}>{venue.avgRating.toFixed(1)}</Text>
              <Text style={styles.reviewsCount}>({venue.totalReviews})</Text>
            </View>
          </View>

          {/* Location & Real-time ETA */}
          <TouchableOpacity style={styles.locRow} onPress={openMaps} activeOpacity={0.7}>
            <Icon name="location-outline" size={16} color={Colors.primary} />
            <Text style={styles.locText} numberOfLines={1}>
              {formatAddress(venue.address)}
            </Text>
            {distanceKm !== null && (
              <View style={styles.etaPill}>
                <Text style={styles.etaText}>
                  {distanceKm > 500 ? `${Math.round(distanceKm)} km` : `${estimateTravelEta(distanceKm)}`}
                </Text>
              </View>
            )}
          </TouchableOpacity>

          {/* ── Core Booking Flow ── */}

          {/* Pitch Selection (Rendered when ground has multiple pitches) */}
          {pitches.length > 1 && (
            <View style={styles.pitchSection}>
              <SectionLabel style={styles.sectionTitle}>Select Pitch</SectionLabel>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pitchRow}>
                {pitches.map((p) => {
                  const sel = p.pitchId === selectedPitchId;
                  return (
                    <TouchableOpacity
                      key={p.pitchId}
                      onPress={() => setSelectedPitchId(p.pitchId)}
                      style={[styles.pitchCard, sel && styles.pitchCardSel]}
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.pitchName, sel && styles.textWhite]}>{p.name}</Text>
                      <Text style={[styles.pitchMeta, sel && styles.textWhite70]}>
                        {p.type} · {p.surface}
                      </Text>
                      <Text style={[styles.pitchPriceTag, sel && styles.textWhite]}>
                        From ৳{p.defaultDayRate.toLocaleString()}/hr
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          )}

          {/* Date Selector */}
          <View style={styles.sectionHeaderRow}>
            <SectionLabel style={styles.sectionTitle}>Select Date</SectionLabel>
            <Text style={styles.monthLabel}>
              {new Date(dateStr).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
            </Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dateRow}>
            {dates.map((d, i) => {
              const sel = i === dateIdx;
              return (
                <TouchableOpacity
                  key={i}
                  onPress={() => setDateIdx(i)}
                  style={[styles.dateCard, sel && styles.dateCardSel]}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.dateDay, sel && styles.textWhite70]}>{i === 0 ? 'Today' : d.day}</Text>
                  <Text style={[styles.dateNum, sel && styles.textWhite]}>{d.date}</Text>
                  <Text style={[styles.dateMonth, sel && styles.textWhite70]}>{d.month}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Slots Header */}
          <View style={styles.sectionHeaderRow}>
            <SectionLabel style={styles.sectionTitle}>Available Slots</SectionLabel>
            <View style={styles.slotCountBadge}>
              <View style={[styles.dot, { backgroundColor: availableSlotsCount > 0 ? Colors.success : Colors.error }]} />
              <Text style={styles.slotSummaryText}>
                {availableSlotsCount} {availableSlotsCount === 1 ? 'slot' : 'slots'} available
              </Text>
            </View>
          </View>

          {/* Direct Chronological Slot Matrix (No Segment Filter Friction) */}
          <View style={[styles.slotGrid, { gap: slotGap }]}>
            {slots.map((s) => {
              const liveStatus = slotOverrides[s.slotId] ?? s.status;
              const booked = liveStatus === 'booked' || liveStatus === 'reserved';
              const sel = s.slotId === selectedSlot;
              const h = parseInt(s.startTime.split(':')[0], 10);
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
                    !booked && !sel && styles.slotAvail,
                  ]}
                >
                  <View style={styles.slotTimeRow}>
                    <Text style={[styles.slotTime, booked && styles.slotTextMuted, sel && styles.textWhite]}>
                      {formatSlotTime(s.startTime)}
                    </Text>
                    {isNight && !booked && (
                      <Icon name="moon" size={11} color={sel ? Colors.white : Colors.interactive} />
                    )}
                  </View>
                  <Text
                    style={[
                      styles.slotPrice,
                      booked && styles.slotTextMuted,
                      sel && styles.textWhite70,
                      !booked && !sel && styles.slotPriceActive,
                    ]}
                  >
                    {booked ? 'Booked' : `৳${s.price.toLocaleString()}`}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {slotsError ? (
            <ErrorState
              message={slotsError}
              onRetry={() => {
                setSlotsError(null);
                DataService.getSlots(venue.venueId, selectedPitchId ?? '', dateStr)
                  .then((s) => setSlots(s))
                  .catch((e) => setSlotsError(errorMessage(e, 'Could not load slots for this date.')));
              }}
            />
          ) : slots.length === 0 && (
            <View style={styles.emptySlots}>
              <Icon name="calendar-outline" size={24} color={Colors.textTertiary} />
              <Text style={styles.emptySlotsText}>No slots available for this date. Please choose another date.</Text>
            </View>
          )}

          {/* ── Amenities ── */}
          <SectionLabel style={styles.sectionTitleSpaced}>Facilities & Amenities</SectionLabel>
          <View style={styles.amenitiesWrap}>
            {venue.amenities.map((a) => (
              <View key={a} style={styles.amenityChip}>
                <Icon name={amenityIcon(a)} size={16} color={Colors.primary} />
                <Text style={styles.amenityChipText}>{amenityLabel(a)}</Text>
              </View>
            ))}
          </View>

          {/* ── Location & Navigation Card ── */}
          <SectionLabel style={styles.sectionTitleSpaced}>Location & Directions</SectionLabel>
          <View style={styles.locationCard}>
            <View style={styles.locCardTop}>
              <View style={styles.locPinIcon}>
                <Icon name="location" size={20} color={Colors.primary} />
              </View>
              <View style={{ flex: 1, marginLeft: Spacing[3] }}>
                <Text style={styles.locCardTitle}>{venue.name}</Text>
                <Text style={styles.locCardAddress}>{formatAddress(venue.address)}</Text>
                {distanceKm !== null && (
                  <Text style={styles.locCardMeta}>
                    🚗 ~{estimateTravelEta(distanceKm)} away ({distanceKm.toFixed(1)} km)
                  </Text>
                )}
              </View>
            </View>
            <View style={styles.locCardActions}>
              <TouchableOpacity style={styles.locActionBtn} onPress={openMaps} activeOpacity={0.8}>
                <Icon name="map-outline" size={16} color={Colors.primary} />
                <Text style={styles.locActionBtnText}>View on Map</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.locActionBtn, styles.locActionPrimary]} onPress={openDirections} activeOpacity={0.8}>
                <Icon name="navigate-outline" size={16} color={Colors.white} />
                <Text style={styles.locActionPrimaryText}>Get Directions</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* ── Player Reviews ── */}
          <View style={styles.sectionHeaderRow}>
            <SectionLabel style={styles.sectionTitle}>Reviews ({venue.totalReviews})</SectionLabel>
            <View style={styles.reviewScoreBadge}>
              <Icon name="star" size={14} color="#F59E0B" />
              <Text style={styles.reviewScoreText}>{venue.avgRating.toFixed(1)}</Text>
            </View>
          </View>

          {reviewsError && venueReviews.length === 0 ? (
            <ErrorState message={reviewsError} onRetry={loadReviews} />
          ) : venueReviews.length === 0 ? (
            <View style={styles.noReviews}>
              <Icon name="chatbubble-ellipses-outline" size={20} color={Colors.textTertiary} />
              <Text style={styles.noReviewsText}>No reviews yet — be the first to play and rate!</Text>
            </View>
          ) : (
            venueReviews.map((r) => (
              <View key={r.reviewId} style={styles.reviewCard}>
                <View style={styles.reviewHead}>
                  <Avatar name={r.playerName} size={36} />
                  <View style={{ flex: 1, marginLeft: Spacing[2.5] }}>
                    <Text style={styles.reviewName}>{r.playerName}</Text>
                    <Text style={styles.reviewMeta}>
                      {r.matchType} · {r.matchDate}
                    </Text>
                  </View>
                  <RatingStars value={r.overallRating} size={12} />
                </View>
                <Text style={styles.reviewComment}>{r.comment}</Text>
                <ReviewPhotos photos={r.highlightPhotos} reviewId={r.reviewId} reviewAuthorId={r.playerId} />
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

      {/* ── Smart Sticky Booking Footer ── */}
      <View style={[styles.bookBar, { paddingBottom: Math.max(insets.bottom, Spacing[3]) }]}>
        <View style={styles.bookBarPriceCol}>
          <Text style={styles.totalLabel}>
            {isChosenAvailable ? 'Selected Slot' : 'Standard Rate'}
          </Text>
          <View style={styles.priceRow}>
            <Text style={styles.totalPrice}>
              ৳{(chosen?.price ?? selectedPitch?.defaultDayRate ?? venue.dayRate).toLocaleString()}
            </Text>
            <Text style={styles.totalUnit}>
              {chosen ? ` / ${formatSlotTime(chosen.startTime)}` : ' / hour'}
            </Text>
          </View>
        </View>
        <Button
          label={isChosenAvailable ? 'Book Slot' : 'Select a Slot'}
          disabled={!isChosenAvailable}
          onPress={() => {
            if (!chosen || !isChosenAvailable) return;
            navigation.navigate('BookingCheckout', {
              venueId: venue.venueId,
              pitchId: selectedPitchId ?? pitches[0]?.pitchId ?? '',
              slotId: chosen.slotId,
              date: dateStr,
            });
          }}
          fullWidth={false}
          size="lg"
          style={styles.bookBtn}
          rightIcon={isChosenAvailable ? <Icon name="arrow-forward" size={18} color={Colors.white} /> : undefined}
        />
      </View>

      {/* ── Sign-in Modal for Guest Players ── */}
      <AuthGateModal
        visible={authModalVisible}
        onClose={() => setAuthModalVisible(false)}
        onSignIn={() => {
          setAuthModalVisible(false);
          (navigation as any).navigate('Auth');
        }}
        title="Sign in to Save Ground"
        subtitle="Create a free account or sign in to save this ground to your favorites and view it anytime."
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.pageBg,
  },

  // ── Redesigned Gallery ──
  gallery: {
    height: 295,
    backgroundColor: Colors.interactive,
    position: 'relative',
  },
  galleryImg: {
    height: 295,
  },
  galleryTopGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  galleryBottomGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 80,
  },
  galleryTop: {
    position: 'absolute',
    left: Spacing[4],
    right: Spacing[4],
    flexDirection: 'row',
    justifyContent: 'space-between',
    zIndex: 10,
  },
  galleryActions: {
    flexDirection: 'row',
    gap: Spacing[2],
  },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.full,
    backgroundColor: 'rgba(0,0,0,0.38)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleBtnSaved: {
    backgroundColor: 'rgba(26, 107, 58, 0.75)',
    borderWidth: 1,
    borderColor: '#4ADE80',
  },
  galleryBottomBar: {
    position: 'absolute',
    bottom: Spacing[8],
    left: Spacing[4],
    right: Spacing[4],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 10,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(0,0,0,0.4)',
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing[2.5],
    paddingVertical: 5,
  },
  dotIndicator: {
    height: 5,
    borderRadius: 3,
  },
  dotIndicatorActive: {
    width: 16,
    backgroundColor: Colors.white,
  },
  dotIndicatorInactive: {
    width: 5,
    backgroundColor: 'rgba(255,255,255,0.4)',
  },
  counter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing[2.5],
    paddingVertical: Spacing[1],
  },
  counterText: {
    fontFamily: Typography.Fonts.bodySemiBold,
    fontSize: Typography.fontSize.xs,
    color: Colors.white,
  },

  // ── Body ──
  body: {
    backgroundColor: Colors.pageBg,
    borderTopLeftRadius: BorderRadius['2xl'],
    borderTopRightRadius: BorderRadius['2xl'],
    marginTop: -20,
    paddingTop: Spacing[5],
    paddingHorizontal: Spacing[5],
  },

  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  title: {
    fontFamily: Typography.Fonts.displayBold,
    fontSize: Typography.fontSize['2xl'],
    color: Colors.textPrimary,
    letterSpacing: -0.5,
  },
  pitchSubtitle: {
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: Typography.fontSize.xs,
    color: Colors.textSecondary,
    marginTop: 2,
    textTransform: 'capitalize',
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#FEF3C7',
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing[2.5],
    paddingVertical: Spacing[1],
  },
  ratingText: {
    fontFamily: Typography.Fonts.bodyBold,
    fontSize: Typography.fontSize.sm,
    color: '#92400E',
  },
  reviewsCount: {
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: Typography.fontSize.xs,
    color: '#B45309',
  },

  locRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: Spacing[2.5],
  },
  locText: {
    flex: 1,
    fontFamily: Typography.Fonts.bodyMedium,
    fontSize: Typography.fontSize.sm,
    color: Colors.textSecondary,
  },
  etaPill: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: Spacing[2],
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
  },
  etaText: {
    fontFamily: Typography.Fonts.bodyBold,
    fontSize: 11,
    color: Colors.primary,
  },

  // ── Sections ──
  sectionTitle: {
    marginVertical: 0,
  },
  sectionTitleSpaced: {
    marginTop: Spacing[6],
    marginBottom: Spacing[3],
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing[5],
    marginBottom: Spacing[3],
  },
  monthLabel: {
    fontFamily: Typography.Fonts.bodySemiBold,
    fontSize: Typography.fontSize.xs,
    color: Colors.textSecondary,
  },

  // ── Pitch Selector ──
  pitchSection: {
    marginTop: Spacing[5],
  },
  pitchRow: {
    gap: Spacing[2.5],
    paddingTop: Spacing[2.5],
    paddingRight: Spacing[4],
  },
  pitchCard: {
    minWidth: 140,
    paddingVertical: Spacing[2.5],
    paddingHorizontal: Spacing[4],
    borderRadius: BorderRadius.xl,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  pitchCardSel: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  pitchName: {
    fontFamily: Typography.Fonts.bodyBold,
    fontSize: Typography.fontSize.sm,
    color: Colors.textPrimary,
  },
  pitchMeta: {
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: 11,
    color: Colors.textTertiary,
    marginTop: 2,
    textTransform: 'capitalize',
  },
  pitchPriceTag: {
    fontFamily: Typography.Fonts.bodySemiBold,
    fontSize: 11,
    color: Colors.primary,
    marginTop: Spacing[1.5],
  },

  // ── Date Row ──
  dateRow: {
    gap: Spacing[2],
    paddingRight: Spacing[4],
  },
  dateCard: {
    width: 60,
    paddingVertical: Spacing[2.5],
    borderRadius: BorderRadius.xl,
    backgroundColor: Colors.card,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  dateCardSel: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  dateDay: {
    fontFamily: Typography.Fonts.bodyMedium,
    fontSize: 11,
    color: Colors.textTertiary,
  },
  dateNum: {
    fontFamily: Typography.Fonts.displayBold,
    fontSize: Typography.fontSize.lg,
    color: Colors.textPrimary,
    marginVertical: 1,
  },
  dateMonth: {
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: 10,
    color: Colors.textTertiary,
  },

  // ── Slot Badges & Summary ──
  slotCountBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  slotSummaryText: {
    fontFamily: Typography.Fonts.bodyMedium,
    fontSize: Typography.fontSize.xs,
    color: Colors.textSecondary,
  },

  // ── Slot Grid ──
  slotGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  slot: {
    paddingVertical: Spacing[2.5],
    paddingHorizontal: Spacing[2],
    borderRadius: BorderRadius.xl,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
  },
  slotTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  slotAvail: {
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  slotBooked: {
    backgroundColor: Colors.sectionBg,
    opacity: 0.6,
  },
  slotSel: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  slotTime: {
    fontFamily: Typography.Fonts.bodyBold,
    fontSize: Typography.fontSize.sm,
    color: Colors.textPrimary,
  },
  slotPrice: {
    fontFamily: Typography.Fonts.bodySemiBold,
    fontSize: 11,
    marginTop: 2,
  },
  slotPriceActive: {
    color: Colors.primary,
  },
  slotTextMuted: {
    color: Colors.textTertiary,
  },
  emptySlots: {
    paddingVertical: Spacing[6],
    alignItems: 'center',
    gap: Spacing[2],
  },
  emptySlotsText: {
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: Typography.fontSize.sm,
    color: Colors.textTertiary,
  },

  // ── Amenities ──
  amenitiesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing[2],
  },
  amenityChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing[3],
    paddingVertical: Spacing[2],
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  amenityChipText: {
    fontFamily: Typography.Fonts.bodyMedium,
    fontSize: Typography.fontSize.xs,
    color: Colors.textSecondary,
  },

  // ── Location Card ──
  locationCard: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius['2xl'],
    padding: Spacing[4],
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  locCardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  locPinIcon: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  locCardTitle: {
    fontFamily: Typography.Fonts.bodyBold,
    fontSize: Typography.fontSize.sm,
    color: Colors.textPrimary,
  },
  locCardAddress: {
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: Typography.fontSize.xs,
    color: Colors.textSecondary,
    marginTop: 2,
    lineHeight: 16,
  },
  locCardMeta: {
    fontFamily: Typography.Fonts.bodySemiBold,
    fontSize: 11,
    color: Colors.primary,
    marginTop: 4,
  },
  locCardActions: {
    flexDirection: 'row',
    gap: Spacing[2.5],
    marginTop: Spacing[4],
    paddingTop: Spacing[3],
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  locActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: Spacing[2.5],
    borderRadius: BorderRadius.xl,
    backgroundColor: Colors.sectionBg,
  },
  locActionBtnText: {
    fontFamily: Typography.Fonts.bodySemiBold,
    fontSize: Typography.fontSize.xs,
    color: Colors.primary,
  },
  locActionPrimary: {
    backgroundColor: Colors.primary,
  },
  locActionPrimaryText: {
    fontFamily: Typography.Fonts.bodySemiBold,
    fontSize: Typography.fontSize.xs,
    color: Colors.white,
  },

  // ── Reviews ──
  reviewScoreBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FEF3C7',
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing[2.5],
    paddingVertical: Spacing[1],
  },
  reviewScoreText: {
    fontFamily: Typography.Fonts.bodyBold,
    fontSize: Typography.fontSize.xs,
    color: '#92400E',
  },
  noReviews: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    padding: Spacing[4],
  },
  noReviewsText: {
    flex: 1,
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: Typography.fontSize.sm,
    color: Colors.textSecondary,
  },
  reviewCard: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    padding: Spacing[4],
    marginBottom: Spacing[2.5],
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  reviewHead: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing[2],
  },
  reviewName: {
    fontFamily: Typography.Fonts.bodyBold,
    fontSize: Typography.fontSize.sm,
    color: Colors.textPrimary,
  },
  reviewMeta: {
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: 11,
    color: Colors.textTertiary,
    marginTop: 1,
  },
  reviewComment: {
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: Typography.fontSize.xs,
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  seeMoreBtn: {
    marginTop: Spacing[2],
  },

  // ── Sticky Book Bar ──
  bookBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.card,
    paddingHorizontal: Spacing[5],
    paddingTop: Spacing[3],
    borderTopLeftRadius: BorderRadius['2xl'],
    borderTopRightRadius: BorderRadius['2xl'],
    shadowColor: Colors.textPrimary,
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 10,
  },
  bookBarPriceCol: {
    flex: 1,
    marginRight: Spacing[3],
  },
  totalLabel: {
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: Typography.fontSize.xs,
    color: Colors.textTertiary,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 1,
  },
  totalPrice: {
    fontFamily: Typography.Fonts.displayBold,
    fontSize: Typography.fontSize.xl,
    color: Colors.primary,
  },
  totalUnit: {
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: Typography.fontSize.xs,
    color: Colors.textTertiary,
  },
  bookBtn: {
    minWidth: 140,
  },

  // Helpers
  textWhite: {
    color: Colors.white,
  },
  textWhite70: {
    color: 'rgba(255,255,255,0.75)',
  },
});
