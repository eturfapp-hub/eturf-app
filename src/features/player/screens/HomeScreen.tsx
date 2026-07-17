import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, ScrollView, TouchableOpacity, StyleSheet, Modal } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { PlayerHomeScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { Chip } from '../../../components/ui/Chip';
import { Button } from '../../../components/ui/Button';
import { SectionLabel } from '../../../components/ui/SectionLabel';
import { VenueCard } from '../../../components/shared/VenueCard';
import { ExploreSearchSheet } from '../components/ExploreSearchSheet';
import { PromoBannerSlider } from '../components/PromoBannerSlider';
import { DataService } from '../../../services/data.service';
import type { Venue } from '../../../types/models';

type Props = PlayerHomeScreenProps<'Home'>;

const FILTERS = ['Near Me', 'Price', 'Size (5v5)', 'Rating'] as const;
const SORTS = ['Recommended', 'Nearest', 'Price: Low to High', 'Top Rated'] as const;
const SIZES = ['All', '5v5', '7v7', '11v11'] as const;

export default function HomeScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [active, setActive] = useState<string>('Near Me');
  const [venues, setVenues] = useState<Venue[]>([]);
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => { DataService.getVenues().then(setVenues).catch(() => {}); }, []);

  const [filterOpen, setFilterOpen] = useState(false);
  const [sort, setSort] = useState<string>('Recommended');
  const [size, setSize] = useState<string>('All');

  const q = query.trim().toLowerCase();
  const filteredVenues = q
    ? venues.filter((v) =>
        v.name.toLowerCase().includes(q) ||
        v.address.toLowerCase().includes(q) ||
        v.city.toLowerCase().includes(q)
      )
    : venues;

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
                <TouchableOpacity style={styles.locRow} activeOpacity={0.7}>
                  <Icon name="location" size={18} color={Colors.primary} />
                  <Text style={styles.locText}>Dhaka, Bangladesh</Text>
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
              <TouchableOpacity style={styles.filterBtn} activeOpacity={0.7} onPress={() => setFilterOpen(true)}>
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
              {FILTERS.map((f) => (
                <Chip
                  key={f}
                  label={f}
                  active={active === f}
                  icon={f === 'Near Me' ? 'locate' : undefined}
                  trailingIcon={f === 'Price' || f === 'Size (5v5)' || f === 'Rating' ? 'chevron-down' : undefined}
                  onPress={() => setActive(f)}
                  style={{ marginRight: Spacing[2] }}
                />
              ))}
            </ScrollView>
          </View>
        }
        renderItem={({ item }) => (
          <VenueCard venue={item} onPress={() => navigation.navigate('GroundDetails', { venueId: item.venueId })} />
        )}
        ListEmptyComponent={
          q ? (
            <View style={styles.empty}>
              <Icon name="search" size={32} color={Colors.textTertiary} />
              <Text style={styles.emptyText}>No grounds found for “{query.trim()}”</Text>
            </View>
          ) : null
        }
      />

      {/* Explore search sheet */}
      <ExploreSearchSheet
        visible={searchOpen}
        initialQuery={query}
        onClose={() => setSearchOpen(false)}
        onSearch={(value) => { setQuery(value); setSearchOpen(false); }}
      />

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
                <Chip key={s} label={s} active={sort === s} onPress={() => setSort(s)} style={styles.option} />
              ))}
            </View>

            <SectionLabel style={styles.groupLabel}>Pitch size</SectionLabel>
            <View style={styles.optionWrap}>
              {SIZES.map((s) => (
                <Chip key={s} label={s} active={size === s} onPress={() => setSize(s)} style={styles.option} />
              ))}
            </View>

            <View style={styles.sheetActions}>
              <View style={styles.resetBtn}>
                <Button label="Reset" variant="secondary" onPress={() => { setSort('Recommended'); setSize('All'); }} />
              </View>
              <View style={styles.applyBtn}>
                <Button label="Apply" onPress={() => setFilterOpen(false)} />
              </View>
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

  empty: { alignItems: 'center', paddingTop: Spacing[6], gap: Spacing[3] },
  emptyText: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.base, color: Colors.textSecondary, textAlign: 'center' },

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
});
