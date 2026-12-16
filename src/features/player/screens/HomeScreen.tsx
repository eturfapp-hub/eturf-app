import React, { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { View, Text, FlatList, ScrollView, TouchableOpacity, StyleSheet, Modal, TextInput, ActivityIndicator } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import type { PlayerHomeScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { LAUNCH_CITY, LAUNCH_LOCATION_LABEL } from '../../../config';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Chip } from '../../../components/ui/Chip';
import { Button } from '../../../components/ui/Button';
import { SectionLabel } from '../../../components/ui/SectionLabel';
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';
import { VenueCard } from '../../../components/shared/VenueCard';
import { PromoBannerSlider } from '../components/PromoBannerSlider';
import { AdBanner } from '../../../components/shared/AdBanner';
import { DataService } from '../../../services/data.service';
import { useNotificationStore } from '../../../store/notificationStore';
import type { Venue } from '../../../types/models';

type Props = PlayerHomeScreenProps<'Home'>;

const SORTS = ['Recommended', 'Nearest', 'Price: Low to High', 'Top Rated'] as const;
const SIZES = ['All', '5v5', '7v7', '11v11'] as const;
// The pilot market comes from config (D-01): one quick city while restricted, none when nationwide.
const QUICK_CITIES = LAUNCH_CITY ? [{ label: LAUNCH_CITY, query: LAUNCH_LOCATION_LABEL }] : [];

type IconName =
  | 'location'
  | 'chevron-down'
  | 'notifications-outline'
  | 'search'
  | 'close-circle'
  | 'options-outline'
  | 'close';

const ICON_MAP: Record<IconName, string> = {
  location: '📍',
  'chevron-down': '⌄',
  'notifications-outline': '🔔',
  search: '🔍',
  'close-circle': '✕',
  'options-outline': '⋮',
  close: '✕',
};

function Icon({ name, size = 18, color = Colors.textPrimary, style }: { name: IconName; size?: number; color?: string; style?: any }) {
  return <Text style={[{ fontSize: size, color }, style]}>{ICON_MAP[name] ?? '◯'}</Text>;
}

export default function HomeScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const venueReqId = useRef(0);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [query, setQuery] = useState('');
  const [locationLabel, setLocationLabel] = useState(LAUNCH_LOCATION_LABEL);
  const [locationPickerOpen, setLocationPickerOpen] = useState(false);
  const [locationQuery, setLocationQuery] = useState('');
  const [locatingGPS, setLocatingGPS] = useState(false);
  const [searchingLocation, setSearchingLocation] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  // Applied filter state (drives list and top chip labels)
  const [nearMe, setNearMe] = useState(true);
  const [appliedPriceSort, setAppliedPriceSort] = useState<'none' | 'asc' | 'desc'>('none');
  const [appliedPriceRange, setAppliedPriceRange] = useState<string>('all');
  const [appliedSizeFilter, setAppliedSizeFilter] = useState<string>('All');
  const [appliedRatingFilter, setAppliedRatingFilter] = useState<number>(0);
  const [appliedSort, setAppliedSort] = useState<string>('Recommended');

  // Unified Filter Sheet state
  const [filterOpen, setFilterOpen] = useState(false);

  // Staged draft filter states (only mutated while sheet is open, committed on Apply)
  const [draftPriceSort, setDraftPriceSort] = useState<'none' | 'asc' | 'desc'>('none');
  const [draftPriceRange, setDraftPriceRange] = useState<string>('all');
  const [draftSizeFilter, setDraftSizeFilter] = useState<string>('All');
  const [draftRatingFilter, setDraftRatingFilter] = useState<number>(0);
  const [draftSort, setDraftSort] = useState<string>('Recommended');

  // Unified Filter Sheet handlers
  const openFilterSheet = () => {
    setDraftSort(appliedSort);
    setDraftSizeFilter(appliedSizeFilter);
    setDraftRatingFilter(appliedRatingFilter);
    setDraftPriceSort(appliedPriceSort);
    setDraftPriceRange(appliedPriceRange);
    setFilterOpen(true);
  };

  const applyFilterSheet = () => {
    setAppliedSort(draftSort);
    setAppliedSizeFilter(draftSizeFilter);
    setAppliedRatingFilter(draftRatingFilter);
    setAppliedPriceSort(draftPriceSort);
    setAppliedPriceRange(draftPriceRange);
    if (draftSort === 'Nearest') setNearMe(true);
    setFilterOpen(false);
  };

  // Active filter count (for badge display)
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (appliedSort !== 'Recommended') count++;
    if (appliedSizeFilter !== 'All') count++;
    if (appliedPriceRange !== 'all' || appliedPriceSort !== 'none') count++;
    if (appliedRatingFilter > 0) count++;
    return count;
  }, [appliedSort, appliedSizeFilter, appliedPriceRange, appliedPriceSort, appliedRatingFilter]);

  // Dynamic price button label
  const getPriceLabel = () => {
    if (appliedPriceSort === 'asc') return 'Low-High';
    if (appliedPriceSort === 'desc') return 'High-Low';
    if (appliedPriceRange === 'under-1500') return '< ৳1,500';
    if (appliedPriceRange === '1500-2500') return '৳1.5k–2.5k';
    if (appliedPriceRange === 'above-2500') return '> ৳2,500';
    return 'Budget';
  };

  const resetAllFilters = () => {
    setNearMe(false);
    setAppliedPriceSort('none');
    setAppliedPriceRange('all');
    setAppliedSizeFilter('All');
    setAppliedRatingFilter(0);
    setAppliedSort('Recommended');
    setDraftPriceSort('none');
    setDraftPriceRange('all');
    setDraftSizeFilter('All');
    setDraftRatingFilter(0);
    setDraftSort('Recommended');
    setQuery('');
  };

  // Refetch on focus (not just mount) so favoriting a venue on GroundDetails is reflected here on return.
  // The pitch-size filter is applied by the server (it knows each venue's real pitch formats).
  const loadVenues = useCallback(() => {
    const reqId = ++venueReqId.current;
    const format =
      appliedSizeFilter === '5v5' ? '5-a-side' : appliedSizeFilter === '7v7' ? '7-a-side' : appliedSizeFilter === '11v11' ? '11-a-side' : undefined;
    setLoadError(null);
    DataService.getVenues(format ? { format } : undefined)
      .then((list) => {
        if (reqId === venueReqId.current) setVenues(list);
      })
      .catch((err: any) => {
        if (reqId === venueReqId.current) setLoadError(err?.message || 'Could not load grounds. Check your connection and try again.');
      })
      .finally(() => {
        if (reqId === venueReqId.current) setLoading(false);
      });
  }, [appliedSizeFilter]);

  useFocusEffect(
    useCallback(() => {
      loadVenues();
    }, [loadVenues]),
  );

  const applyCoords = async (latitude: number, longitude: number) => {
    const [place] = await Location.reverseGeocodeAsync({ latitude, longitude });
    const label = [place?.city ?? place?.subregion, place?.country].filter(Boolean).join(', ');
    if (label) setLocationLabel(label);
  };

  const useCurrentLocation = async () => {
    setLocatingGPS(true);
    setLocationError(null);
    try {
      let { status } = await Location.getForegroundPermissionsAsync();
      if (status !== 'granted') {
        ({ status } = await Location.requestForegroundPermissionsAsync());
      }
      if (status !== 'granted') {
        setLocationError('Location permission denied');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      await applyCoords(pos.coords.latitude, pos.coords.longitude);
      setLocationPickerOpen(false);
      setLocationQuery('');
    } catch {
      setLocationError('Could not detect your location');
    } finally {
      setLocatingGPS(false);
    }
  };

  const searchLocation = async (text?: string) => {
    const q = (text ?? locationQuery).trim();
    if (!q) return;
    setSearchingLocation(true);
    setLocationError(null);
    try {
      const results = await Location.geocodeAsync(q);
      if (results.length === 0) {
        setLocationError(`Couldn't find "${q}"`);
        return;
      }
      await applyCoords(results[0].latitude, results[0].longitude);
      setLocationPickerOpen(false);
      setLocationQuery('');
    } catch {
      setLocationError('Search failed — try again');
    } finally {
      setSearchingLocation(false);
    }
  };

  // Detect location on first mount only — after that, the player is in control via the picker.
  useEffect(() => {
    useCurrentLocation();
  }, []);

  const q = query.trim().toLowerCase();
  const filteredVenues = useMemo(() => {
    let list = [...venues];

    // 1. Text search
    if (q) {
      list = list.filter(
        (v) =>
          v.name.toLowerCase().includes(q) ||
          v.address.toLowerCase().includes(q) ||
          v.city.toLowerCase().includes(q)
      );
    }

    // 2. Rating filter
    if (appliedRatingFilter > 0) {
      list = list.filter((v) => (v.avgRating ?? 0) >= appliedRatingFilter);
    }

    // 3. Price range filter
    if (appliedPriceRange === 'under-1500') {
      list = list.filter((v) => Math.min(v.dayRate, v.nightRate) < 1500);
    } else if (appliedPriceRange === '1500-2500') {
      list = list.filter((v) => {
        const minRate = Math.min(v.dayRate, v.nightRate);
        return minRate >= 1500 && minRate <= 2500;
      });
    } else if (appliedPriceRange === 'above-2500') {
      list = list.filter((v) => Math.min(v.dayRate, v.nightRate) > 2500);
    }

    // 4. Pitch size: filtered server-side in loadVenues().

    // 5. Sorting
    if (appliedPriceSort === 'asc') {
      list.sort((a, b) => Math.min(a.dayRate, a.nightRate) - Math.min(b.dayRate, b.nightRate));
    } else if (appliedPriceSort === 'desc') {
      list.sort((a, b) => Math.min(b.dayRate, b.nightRate) - Math.min(a.dayRate, a.nightRate));
    } else if (nearMe || appliedSort === 'Nearest') {
      list.sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));
    } else if (appliedSort === 'Price: Low to High') {
      list.sort((a, b) => Math.min(a.dayRate, a.nightRate) - Math.min(b.dayRate, b.nightRate));
    } else if (appliedSort === 'Top Rated') {
      list.sort((a, b) => (b.avgRating ?? 0) - (a.avgRating ?? 0));
    }

    return list;
  }, [venues, q, nearMe, appliedPriceSort, appliedPriceRange, appliedRatingFilter, appliedSort]);

  return (
    <View style={styles.screen}>
      <FlatList
        data={filteredVenues}
        keyExtractor={(v, index) => v.venueId || (v as any)._id || (v as any).id || `venue-${index}`}
        contentContainerStyle={{ paddingTop: insets.top + Spacing[2], paddingHorizontal: Spacing[5], paddingBottom: Spacing[6] }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ListHeaderComponent={
          <View>
            {/* Location + notifications */}
            <View style={styles.topRow}>
              <View>
                <SectionLabel>Location</SectionLabel>
                <TouchableOpacity style={styles.locRow} activeOpacity={0.7} onPress={() => setLocationPickerOpen(true)}>
                  <Icon name="location" size={18} color={Colors.primary} />
                  <Text style={styles.locText}>{locationLabel}</Text>
                  <Icon name="chevron-down" size={16} color={Colors.textSecondary} />
                </TouchableOpacity>
              </View>
              <TouchableOpacity accessibilityRole="button" accessibilityLabel="Notifications" style={styles.bell} activeOpacity={0.7} onPress={() => navigation.navigate('Notifications')}>
                <Icon name="notifications-outline" size={22} color={Colors.textPrimary} />
                {useNotificationStore((s) => s.unreadCount) > 0 && <View style={styles.bellDot} />}
              </TouchableOpacity>
            </View>

            {/* Direct inline search bar */}
            <View style={styles.search}>
              <Icon name="search" size={20} color={Colors.textTertiary} />
              <TextInput accessibilityLabel="Search ground or location"
                style={styles.searchInput}
                value={query}
                onChangeText={setQuery}
                placeholder="Search ground or location"
                placeholderTextColor={Colors.textTertiary}
                returnKeyType="search"
                autoCorrect={false}
                clearButtonMode="while-editing"
              />
              {query.length > 0 && (
                <TouchableOpacity accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => setQuery('')} hitSlop={hit} style={styles.clearBtn}>
                  <Icon name="close-circle" size={18} color={Colors.textTertiary} />
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={[styles.filterBtn, activeFilterCount > 0 && styles.filterBtnActive]}
                activeOpacity={0.7}
                onPress={openFilterSheet}
              >
                <Icon
                  name="options-outline"
                  size={18}
                  color={activeFilterCount > 0 ? Colors.white : Colors.primary}
                />
                {activeFilterCount > 0 && (
                  <View style={styles.filterCountBadge}>
                    <Text style={styles.filterCountText}>{activeFilterCount}</Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>

            {/* Live ads (admin-managed), then coupon banners */}
            <AdBanner onOpenVenue={(venueId) => navigation.navigate('GroundDetails', { venueId })} />
            <PromoBannerSlider />

            {/* Quick Filter chips */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chips}
            >
              <Chip
                label="Near Me"
                active={nearMe}
                icon="locate"
                onPress={() => setNearMe((prev) => !prev)}
                style={{ marginRight: Spacing[2] }}
              />

              {SIZES.map((size) => (
                <Chip
                  key={size}
                  label={size === 'All' ? 'All Formats' : size}
                  active={appliedSizeFilter === size}
                  onPress={() => setAppliedSizeFilter(size)}
                  style={{ marginRight: Spacing[2] }}
                />
              ))}

              <Chip
                label="Top Rated (4.5+ ★)"
                active={appliedRatingFilter === 4.5}
                onPress={() => setAppliedRatingFilter((prev) => (prev === 4.5 ? 0 : 4.5))}
                style={{ marginRight: Spacing[2] }}
              />

              <Chip
                label={appliedPriceRange !== 'all' || appliedPriceSort !== 'none' ? getPriceLabel() : 'Budget'}
                active={appliedPriceRange !== 'all' || appliedPriceSort !== 'none'}
                trailingIcon="chevron-down"
                onPress={openFilterSheet}
                style={{ marginRight: Spacing[2] }}
              />
            </ScrollView>
          </View>
        }
        renderItem={({ item }) => (
          <VenueCard
            venue={item}
            onPress={() => navigation.navigate('GroundDetails', { venueId: item.venueId })}
            showImageCarousel={false}
          />
        )}
        ListEmptyComponent={
          loading ? (
            <LoadingSpinner message="Loading grounds..." style={{ paddingVertical: Spacing[10] }} />
          ) : loadError ? (
            <View style={styles.empty}>
              <Icon name="search" size={36} color={Colors.textTertiary} />
              <Text style={styles.emptyText}>{loadError}</Text>
              <TouchableOpacity style={styles.emptyResetBtn} activeOpacity={0.7} onPress={loadVenues}>
                <Text style={styles.emptyResetText}>Try again</Text>
              </TouchableOpacity>
            </View>
          ) : filteredVenues.length === 0 ? (
            <View style={styles.empty}>
              <Icon name="search" size={36} color={Colors.textTertiary} />
              <Text style={styles.emptyText}>
                {q
                  ? `No grounds found matching “${query.trim()}” with active filters.`
                  : 'No grounds found matching your active filters.'}
              </Text>
              <TouchableOpacity
                style={styles.emptyResetBtn}
                activeOpacity={0.7}
                onPress={resetAllFilters}
              >
                <Text style={styles.emptyResetText}>Clear All Filters</Text>
              </TouchableOpacity>
            </View>
          ) : null
        }
      />

      {/* Unified Master Filter sheet */}
      <Modal transparent visible={filterOpen} animationType="slide" onRequestClose={() => setFilterOpen(false)}>
        <View style={styles.backdrop}>
          <TouchableOpacity style={styles.backdropTap} activeOpacity={1} onPress={() => setFilterOpen(false)} />
          <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, Spacing[5]) }]}>
            <View style={styles.sheetGrabber} />
            <View style={styles.sheetHead}>
              <Text style={styles.sheetTitle}>Filters & Sorting</Text>
              <TouchableOpacity onPress={() => setFilterOpen(false)} hitSlop={hit}>
                <Icon name="close" size={22} color={Colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 420 }}>
              <SectionLabel style={styles.groupLabel}>Sort by</SectionLabel>
              <View style={styles.optionWrap}>
                {SORTS.map((s) => (
                  <Chip
                    key={s}
                    label={s}
                    active={draftSort === s}
                    onPress={() => setDraftSort(s)}
                    style={styles.option}
                  />
                ))}
              </View>

              <SectionLabel style={styles.groupLabel}>Budget per hour</SectionLabel>
              <View style={styles.optionWrap}>
                <Chip
                  label="All Prices"
                  active={draftPriceRange === 'all'}
                  onPress={() => setDraftPriceRange('all')}
                  style={styles.option}
                />
                <Chip
                  label="Under ৳1,500"
                  active={draftPriceRange === 'under-1500'}
                  onPress={() => setDraftPriceRange('under-1500')}
                  style={styles.option}
                />
                <Chip
                  label="৳1,500 – ৳2,500"
                  active={draftPriceRange === '1500-2500'}
                  onPress={() => setDraftPriceRange('1500-2500')}
                  style={styles.option}
                />
                <Chip
                  label="Above ৳2,500"
                  active={draftPriceRange === 'above-2500'}
                  onPress={() => setDraftPriceRange('above-2500')}
                  style={styles.option}
                />
              </View>

              <SectionLabel style={styles.groupLabel}>Pitch Format</SectionLabel>
              <View style={styles.optionWrap}>
                {SIZES.map((s) => (
                  <Chip
                    key={s}
                    label={s === 'All' ? 'All Sizes' : s}
                    active={draftSizeFilter === s}
                    onPress={() => setDraftSizeFilter(s)}
                    style={styles.option}
                  />
                ))}
              </View>

              <SectionLabel style={styles.groupLabel}>Minimum Rating</SectionLabel>
              <View style={styles.optionWrap}>
                <Chip label="All Ratings" active={draftRatingFilter === 0} onPress={() => setDraftRatingFilter(0)} style={styles.option} />
                <Chip label="4.5+ ★ (Top Rated)" active={draftRatingFilter === 4.5} onPress={() => setDraftRatingFilter(4.5)} style={styles.option} />
                <Chip label="4.0+ ★ (Very Good)" active={draftRatingFilter === 4.0} onPress={() => setDraftRatingFilter(4.0)} style={styles.option} />
                <Chip label="3.5+ ★ (Good)" active={draftRatingFilter === 3.5} onPress={() => setDraftRatingFilter(3.5)} style={styles.option} />
              </View>
            </ScrollView>

            <View style={styles.sheetActions}>
              <View style={styles.resetBtn}>
                <Button
                  label="Reset"
                  variant="secondary"
                  onPress={() => {
                    setDraftSort('Recommended');
                    setDraftSizeFilter('All');
                    setDraftRatingFilter(0);
                    setDraftPriceSort('none');
                    setDraftPriceRange('all');
                  }}
                />
              </View>
              <View style={styles.applyBtn}>
                <Button label="Apply Filters" onPress={applyFilterSheet} />
              </View>
            </View>
          </View>
        </View>
      </Modal>

      {/* Location picker sheet */}
      <Modal transparent visible={locationPickerOpen} animationType="slide" onRequestClose={() => setLocationPickerOpen(false)}>
        <View style={styles.backdrop}>
          <TouchableOpacity style={styles.backdropTap} activeOpacity={1} onPress={() => setLocationPickerOpen(false)} />
          <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, Spacing[5]) }]}>
            <View style={styles.sheetGrabber} />
            <View style={styles.sheetHead}>
              <Text style={styles.sheetTitle}>Change Location</Text>
              <TouchableOpacity onPress={() => setLocationPickerOpen(false)} hitSlop={hit}><Icon name="close" size={22} color={Colors.textPrimary} /></TouchableOpacity>
            </View>

            <View style={styles.locSearchRow}>
              <Icon name="search" size={18} color={Colors.textTertiary} />
              <TextInput accessibilityLabel="Search for a city or area"
                style={styles.locSearchInput}
                placeholder="Search for a city or area"
                placeholderTextColor={Colors.textTertiary}
                value={locationQuery}
                onChangeText={(t) => { setLocationQuery(t); setLocationError(null); }}
                onSubmitEditing={() => searchLocation()}
                returnKeyType="search"
                autoFocus
              />
              {searchingLocation && <ActivityIndicator size="small" color={Colors.primary} />}
            </View>
            {locationError && <Text style={styles.locError}>{locationError}</Text>}

            <TouchableOpacity style={styles.currentLocBtn} onPress={useCurrentLocation} disabled={locatingGPS}>
              {locatingGPS ? (
                <ActivityIndicator size="small" color={Colors.primary} />
              ) : (
                <Icon name="location" size={16} color={Colors.primary} />
              )}
              <Text style={styles.currentLocText}>Use my current location</Text>
            </TouchableOpacity>

            <SectionLabel style={styles.groupLabel}>Popular cities</SectionLabel>
            <View style={styles.optionWrap}>
              {QUICK_CITIES.map((c) => (
                <Chip key={c.label} label={c.label} onPress={() => searchLocation(c.query)} style={styles.option} />
              ))}
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const hit = { top: 8, bottom: 8, left: 8, right: 8 };

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  topRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: Spacing[4] },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  locText: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.lg, color: Colors.textPrimary },
  bell: {
    width: 44, height: 44, borderRadius: BorderRadius.lg, backgroundColor: Colors.card,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: Colors.textPrimary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 12, elevation: 2,
  },
  bellDot: { position: 'absolute', top: 11, right: 12, width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.error, borderWidth: 1.5, borderColor: Colors.card },

  search: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing[2],
    backgroundColor: Colors.card, borderRadius: BorderRadius.xl,
    paddingHorizontal: Spacing[4], height: 54, marginBottom: Spacing[4],
    shadowColor: Colors.textPrimary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.04, shadowRadius: 12, elevation: 1,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: Typography.fontSize.base,
    color: Colors.textPrimary,
    paddingVertical: 0,
  },
  clearBtn: { padding: Spacing[1] },
  filterBtn: {
    width: 38,
    minHeight: 38,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  filterBtnActive: {
    backgroundColor: Colors.primary,
  },
  filterCountBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: Colors.primaryDark,
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: Colors.white,
  },
  filterCountText: {
    fontFamily: Typography.Fonts.bodyBold,
    fontSize: 9,
    color: Colors.white,
  },

  empty: { alignItems: 'center', paddingTop: Spacing[6], gap: Spacing[3], paddingHorizontal: Spacing[4] },
  emptyText: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.base, color: Colors.textSecondary, textAlign: 'center' },
  emptyResetBtn: { marginTop: Spacing[2], paddingHorizontal: Spacing[4], paddingVertical: Spacing[2], borderRadius: BorderRadius.full, backgroundColor: Colors.primaryLight },
  emptyResetText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.primary },

  chips: { paddingBottom: Spacing[5], paddingRight: Spacing[4] },

  // Filter sheet
  backdrop: { flex: 1, backgroundColor: 'rgba(20,28,24,0.5)', justifyContent: 'flex-end' },
  backdropTap: { flex: 1 },
  sheet: { backgroundColor: Colors.card, borderTopLeftRadius: BorderRadius['3xl'], borderTopRightRadius: BorderRadius['3xl'], paddingHorizontal: Spacing[5], paddingTop: Spacing[3] },
  sheetGrabber: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: Colors.border, marginBottom: Spacing[4] },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing[4] },
  sheetTitle: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.xl, color: Colors.textPrimary },
  groupLabel: { marginTop: Spacing[2], marginBottom: Spacing[3] },
  optionWrap: { flexDirection: 'row', flexWrap: 'wrap' },
  option: { marginRight: Spacing[2], marginBottom: Spacing[2] },
  sheetActions: { flexDirection: 'row', gap: Spacing[3], marginTop: Spacing[5] },
  resetBtn: { flex: 1 },
  applyBtn: { flex: 2 },

  // Location picker sheet
  locSearchRow: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing[2],
    backgroundColor: Colors.sectionBg, borderRadius: BorderRadius.xl,
    paddingHorizontal: Spacing[4], height: 50,
  },
  locSearchInput: { flex: 1, fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  locError: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.error, marginTop: Spacing[2] },
  currentLocBtn: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2], marginTop: Spacing[4], paddingVertical: Spacing[2] },
  currentLocText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.primary },
});
