import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { View, Text, FlatList, ScrollView, TouchableOpacity, StyleSheet, Modal, TextInput, ActivityIndicator } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import type { PlayerHomeScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Chip } from '../../../components/ui/Chip';
import { Button } from '../../../components/ui/Button';
import { SectionLabel } from '../../../components/ui/SectionLabel';
import { VenueCard } from '../../../components/shared/VenueCard';
import { ExploreSearchSheet, type ExploreSearchFilters } from '../components/ExploreSearchSheet';
import { PromoBannerSlider } from '../components/PromoBannerSlider';
import { DataService } from '../../../services/data.service';
import { pitches as mockPitches } from '../../../services/mockData';
import type { Venue } from '../../../types/models';

type Props = PlayerHomeScreenProps<'Home'>;

const SORTS = ['Recommended', 'Nearest', 'Price: Low to High', 'Top Rated'] as const;
const SIZES = ['All', '5v5', '7v7', '11v11'] as const;
// TEMP: only Sylhet is live for now — add Dhaka/Chattogram back once they launch.
const QUICK_CITIES = [{ label: 'Sylhet', query: 'Sylhet, Bangladesh' }];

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
  const [venues, setVenues] = useState<Venue[]>([]);
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [locationLabel, setLocationLabel] = useState('Sylhet, Bangladesh');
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

  // Sheet open state
  const [priceSheetOpen, setPriceSheetOpen] = useState(false);
  const [sizeSheetOpen, setSizeSheetOpen] = useState(false);
  const [ratingSheetOpen, setRatingSheetOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);

  // Staged draft filter states (only mutated while sheet is open, committed on Apply)
  const [draftPriceSort, setDraftPriceSort] = useState<'none' | 'asc' | 'desc'>('none');
  const [draftPriceRange, setDraftPriceRange] = useState<string>('all');
  const [draftSizeFilter, setDraftSizeFilter] = useState<string>('All');
  const [draftRatingFilter, setDraftRatingFilter] = useState<number>(0);
  const [draftSort, setDraftSort] = useState<string>('Recommended');

  // Open sheet handlers (initialize draft from applied state)
  const openPriceSheet = () => {
    setDraftPriceSort(appliedPriceSort);
    setDraftPriceRange(appliedPriceRange);
    setPriceSheetOpen(true);
  };

  const applyPriceSheet = () => {
    setAppliedPriceSort(draftPriceSort);
    setAppliedPriceRange(draftPriceRange);
    setPriceSheetOpen(false);
  };

  const openSizeSheet = () => {
    setDraftSizeFilter(appliedSizeFilter);
    setSizeSheetOpen(true);
  };

  const applySizeSheet = () => {
    setAppliedSizeFilter(draftSizeFilter);
    setSizeSheetOpen(false);
  };

  const openRatingSheet = () => {
    setDraftRatingFilter(appliedRatingFilter);
    setRatingSheetOpen(true);
  };

  const applyRatingSheet = () => {
    setAppliedRatingFilter(draftRatingFilter);
    setRatingSheetOpen(false);
  };

  const openFilterSheet = () => {
    setDraftSort(appliedSort);
    setDraftSizeFilter(appliedSizeFilter);
    setDraftRatingFilter(appliedRatingFilter);
    setFilterOpen(true);
  };

  const applyFilterSheet = () => {
    setAppliedSort(draftSort);
    setAppliedSizeFilter(draftSizeFilter);
    setAppliedRatingFilter(draftRatingFilter);
    if (draftSort === 'Nearest') setNearMe(true);
    if (draftSort === 'Price: Low to High') setAppliedPriceSort('asc');
    setFilterOpen(false);
  };

  // Dynamic price button label
  const getPriceLabel = () => {
    if (appliedPriceSort === 'asc') return 'Price: Low-High';
    if (appliedPriceSort === 'desc') return 'Price: High-Low';
    if (appliedPriceRange === 'under-1500') return '< ৳1,500';
    if (appliedPriceRange === '1500-2500') return '৳1.5k–2.5k';
    if (appliedPriceRange === 'above-2500') return '> ৳2,500';
    return 'Price';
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
  useFocusEffect(
    useCallback(() => {
      DataService.getVenues().then(setVenues).catch(() => {});
    }, []),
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

  const handleExploreSearch = (value: string, filters: ExploreSearchFilters) => {
    setQuery(value);
    setSearchOpen(false);
    DataService.getVenues(filters).then(setVenues).catch(() => {});
  };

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

    // 4. Pitch size filter
    if (appliedSizeFilter !== 'All') {
      const targetType =
        appliedSizeFilter === '5v5' ? '5-a-side' : appliedSizeFilter === '7v7' ? '7-a-side' : '11-a-side';
      list = list.filter((v) => {
        const hasPitch = mockPitches.some((p) => p.venueId === v.venueId && p.type === targetType);
        if (hasPitch) return true;
        const text = `${v.name} ${v.description}`.toLowerCase();
        if (appliedSizeFilter === '5v5' && (text.includes('5-a-side') || text.includes('5v5') || text.includes('futsal') || text.includes('cage'))) return true;
        if (appliedSizeFilter === '7v7' && (text.includes('7-a-side') || text.includes('7v7'))) return true;
        if (appliedSizeFilter === '11v11' && (text.includes('11-a-side') || text.includes('11v11') || text.includes('stadium'))) return true;
        return false;
      });
    }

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
  }, [venues, q, nearMe, appliedPriceSort, appliedPriceRange, appliedSizeFilter, appliedRatingFilter, appliedSort]);

  return (
    <View style={styles.screen}>
      <FlatList
        data={filteredVenues}
        keyExtractor={(v) => v.venueId}
        contentContainerStyle={{ paddingTop: insets.top + Spacing[2], paddingHorizontal: Spacing[5], paddingBottom: Spacing[6] }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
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
              <TouchableOpacity style={styles.bell} activeOpacity={0.7} onPress={() => navigation.navigate('Notifications')}>
                <Icon name="notifications-outline" size={22} color={Colors.textPrimary} />
                <View style={styles.bellDot} />
              </TouchableOpacity>
            </View>

            {/* Search bar — opens the explore search sheet */}
            <TouchableOpacity style={styles.search} activeOpacity={0.8} onPress={() => setSearchOpen(true)}>
              <Icon name="search" size={20} color={Colors.textTertiary} />
              <Text style={q ? styles.searchQuery : styles.searchPlaceholder} numberOfLines={1}>
                {q ? query.trim() : 'Search ground or location'}
              </Text>
              {q.length > 0 && (
                <TouchableOpacity onPress={() => setQuery('')} hitSlop={hit}>
                  <Icon name="close-circle" size={18} color={Colors.textTertiary} />
                </TouchableOpacity>
              )}
              <TouchableOpacity style={styles.filterBtn} activeOpacity={0.7} onPress={openFilterSheet}>
                <Icon name="options-outline" size={18} color={Colors.primary} />
              </TouchableOpacity>
            </TouchableOpacity>

            {/* Promotional banners */}
            <PromoBannerSlider
              onPressOffer={() => (navigation.getParent() as any)?.navigate('ProfileTab', { screen: 'Offers' })}
            />

            {/* Filter chips */}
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

              <Chip
                label={getPriceLabel()}
                active={appliedPriceSort !== 'none' || appliedPriceRange !== 'all'}
                trailingIcon="chevron-down"
                onPress={openPriceSheet}
                style={{ marginRight: Spacing[2] }}
              />

              <Chip
                label={appliedSizeFilter === 'All' ? 'Size' : `Size (${appliedSizeFilter})`}
                active={appliedSizeFilter !== 'All'}
                trailingIcon="chevron-down"
                onPress={openSizeSheet}
                style={{ marginRight: Spacing[2] }}
              />

              <Chip
                label={appliedRatingFilter === 0 ? 'Rating' : `Rating (${appliedRatingFilter}+)`}
                active={appliedRatingFilter > 0}
                trailingIcon="chevron-down"
                onPress={openRatingSheet}
                style={{ marginRight: Spacing[2] }}
              />
            </ScrollView>
          </View>
        }
        renderItem={({ item }) => (
          <VenueCard venue={item} onPress={() => navigation.navigate('GroundDetails', { venueId: item.venueId })} />
        )}
        ListEmptyComponent={
          filteredVenues.length === 0 ? (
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

      {/* Explore search sheet */}
      <ExploreSearchSheet
        visible={searchOpen}
        initialQuery={query}
        onClose={() => setSearchOpen(false)}
        onSearch={handleExploreSearch}
      />

      {/* Price filter sheet */}
      <Modal transparent visible={priceSheetOpen} animationType="slide" onRequestClose={() => setPriceSheetOpen(false)}>
        <View style={styles.backdrop}>
          <TouchableOpacity style={styles.backdropTap} activeOpacity={1} onPress={() => setPriceSheetOpen(false)} />
          <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, Spacing[5]) }]}>
            <View style={styles.sheetGrabber} />
            <View style={styles.sheetHead}>
              <Text style={styles.sheetTitle}>Price & Budget</Text>
              <TouchableOpacity onPress={() => setPriceSheetOpen(false)} hitSlop={hit}>
                <Icon name="close" size={22} color={Colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <SectionLabel style={styles.groupLabel}>Sort by price</SectionLabel>
            <View style={styles.optionWrap}>
              <Chip
                label="Default"
                active={draftPriceSort === 'none'}
                onPress={() => setDraftPriceSort('none')}
                style={styles.option}
              />
              <Chip
                label="Price: Low to High"
                active={draftPriceSort === 'asc'}
                onPress={() => setDraftPriceSort('asc')}
                style={styles.option}
              />
              <Chip
                label="Price: High to Low"
                active={draftPriceSort === 'desc'}
                onPress={() => setDraftPriceSort('desc')}
                style={styles.option}
              />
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

            <View style={styles.sheetActions}>
              <View style={styles.resetBtn}>
                <Button
                  label="Reset"
                  variant="secondary"
                  onPress={() => {
                    setDraftPriceSort('none');
                    setDraftPriceRange('all');
                  }}
                />
              </View>
              <View style={styles.applyBtn}>
                <Button label="Apply" onPress={applyPriceSheet} />
              </View>
            </View>
          </View>
        </View>
      </Modal>

      {/* Pitch size sheet */}
      <Modal transparent visible={sizeSheetOpen} animationType="slide" onRequestClose={() => setSizeSheetOpen(false)}>
        <View style={styles.backdrop}>
          <TouchableOpacity style={styles.backdropTap} activeOpacity={1} onPress={() => setSizeSheetOpen(false)} />
          <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, Spacing[5]) }]}>
            <View style={styles.sheetGrabber} />
            <View style={styles.sheetHead}>
              <Text style={styles.sheetTitle}>Pitch Size</Text>
              <TouchableOpacity onPress={() => setSizeSheetOpen(false)} hitSlop={hit}>
                <Icon name="close" size={22} color={Colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <SectionLabel style={styles.groupLabel}>Select format</SectionLabel>
            <View style={styles.optionWrap}>
              <Chip
                label="All Sizes"
                active={draftSizeFilter === 'All'}
                onPress={() => setDraftSizeFilter('All')}
                style={styles.option}
              />
              <Chip
                label="5v5 (5-a-side)"
                active={draftSizeFilter === '5v5'}
                onPress={() => setDraftSizeFilter('5v5')}
                style={styles.option}
              />
              <Chip
                label="7v7 (7-a-side)"
                active={draftSizeFilter === '7v7'}
                onPress={() => setDraftSizeFilter('7v7')}
                style={styles.option}
              />
              <Chip
                label="11v11 (11-a-side)"
                active={draftSizeFilter === '11v11'}
                onPress={() => setDraftSizeFilter('11v11')}
                style={styles.option}
              />
            </View>

            <View style={styles.sheetActions}>
              <View style={styles.resetBtn}>
                <Button
                  label="Reset"
                  variant="secondary"
                  onPress={() => setDraftSizeFilter('All')}
                />
              </View>
              <View style={styles.applyBtn}>
                <Button label="Apply" onPress={applySizeSheet} />
              </View>
            </View>
          </View>
        </View>
      </Modal>

      {/* Rating sheet */}
      <Modal transparent visible={ratingSheetOpen} animationType="slide" onRequestClose={() => setRatingSheetOpen(false)}>
        <View style={styles.backdrop}>
          <TouchableOpacity style={styles.backdropTap} activeOpacity={1} onPress={() => setRatingSheetOpen(false)} />
          <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, Spacing[5]) }]}>
            <View style={styles.sheetGrabber} />
            <View style={styles.sheetHead}>
              <Text style={styles.sheetTitle}>Minimum Rating</Text>
              <TouchableOpacity onPress={() => setRatingSheetOpen(false)} hitSlop={hit}>
                <Icon name="close" size={22} color={Colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <SectionLabel style={styles.groupLabel}>Select rating</SectionLabel>
            <View style={styles.optionWrap}>
              <Chip
                label="All Ratings"
                active={draftRatingFilter === 0}
                onPress={() => setDraftRatingFilter(0)}
                style={styles.option}
              />
              <Chip
                label="4.5+ ★ (Top Rated)"
                active={draftRatingFilter === 4.5}
                onPress={() => setDraftRatingFilter(4.5)}
                style={styles.option}
              />
              <Chip
                label="4.0+ ★ (Very Good)"
                active={draftRatingFilter === 4.0}
                onPress={() => setDraftRatingFilter(4.0)}
                style={styles.option}
              />
              <Chip
                label="3.5+ ★ (Good)"
                active={draftRatingFilter === 3.5}
                onPress={() => setDraftRatingFilter(3.5)}
                style={styles.option}
              />
            </View>

            <View style={styles.sheetActions}>
              <View style={styles.resetBtn}>
                <Button
                  label="Reset"
                  variant="secondary"
                  onPress={() => setDraftRatingFilter(0)}
                />
              </View>
              <View style={styles.applyBtn}>
                <Button label="Apply" onPress={applyRatingSheet} />
              </View>
            </View>
          </View>
        </View>
      </Modal>

      {/* Filter sheet */}
      <Modal transparent visible={filterOpen} animationType="slide" onRequestClose={() => setFilterOpen(false)}>
        <View style={styles.backdrop}>
          <TouchableOpacity style={styles.backdropTap} activeOpacity={1} onPress={() => setFilterOpen(false)} />
          <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, Spacing[5]) }]}>
            <View style={styles.sheetGrabber} />
            <View style={styles.sheetHead}>
              <Text style={styles.sheetTitle}>Filters</Text>
              <TouchableOpacity onPress={() => setFilterOpen(false)} hitSlop={hit}><Icon name="close" size={22} color={Colors.textPrimary} /></TouchableOpacity>
            </View>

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

            <SectionLabel style={styles.groupLabel}>Pitch size</SectionLabel>
            <View style={styles.optionWrap}>
              {SIZES.map((s) => (
                <Chip key={s} label={s} active={draftSizeFilter === s} onPress={() => setDraftSizeFilter(s)} style={styles.option} />
              ))}
            </View>

            <SectionLabel style={styles.groupLabel}>Minimum Rating</SectionLabel>
            <View style={styles.optionWrap}>
              <Chip label="All" active={draftRatingFilter === 0} onPress={() => setDraftRatingFilter(0)} style={styles.option} />
              <Chip label="4.5+ ★" active={draftRatingFilter === 4.5} onPress={() => setDraftRatingFilter(4.5)} style={styles.option} />
              <Chip label="4.0+ ★" active={draftRatingFilter === 4.0} onPress={() => setDraftRatingFilter(4.0)} style={styles.option} />
              <Chip label="3.5+ ★" active={draftRatingFilter === 3.5} onPress={() => setDraftRatingFilter(3.5)} style={styles.option} />
            </View>

            <View style={styles.sheetActions}>
              <View style={styles.resetBtn}>
                <Button
                  label="Reset"
                  variant="secondary"
                  onPress={() => {
                    setDraftSort('Recommended');
                    setDraftSizeFilter('All');
                    setDraftRatingFilter(0);
                  }}
                />
              </View>
              <View style={styles.applyBtn}>
                <Button label="Apply" onPress={applyFilterSheet} />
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
              <TextInput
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
  searchPlaceholder: { flex: 1, fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.base, color: Colors.textTertiary },
  searchQuery: { flex: 1, fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  filterBtn: { width: 34, height: 34, borderRadius: BorderRadius.md, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },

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
