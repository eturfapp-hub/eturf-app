import React, { useState } from 'react';
import { View, Text, FlatList, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { PlayerHomeScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { Chip } from '../../../components/ui/Chip';
import { SectionLabel } from '../../../components/ui/SectionLabel';
import { VenueCard } from '../../../components/shared/VenueCard';
import { venues } from '../../../services/mockData';

type Props = PlayerHomeScreenProps<'Home'>;

const FILTERS = ['Near Me', 'Price', 'Size (5v5)', 'Rating'] as const;

export default function HomeScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [active, setActive] = useState<string>('Near Me');

  return (
    <View style={styles.screen}>
      <FlatList
        data={venues}
        keyExtractor={(v) => v.venueId}
        contentContainerStyle={{ paddingTop: insets.top + Spacing[2], paddingHorizontal: Spacing[5], paddingBottom: Spacing[6] }}
        showsVerticalScrollIndicator={false}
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
              <TouchableOpacity style={styles.bell} activeOpacity={0.7}>
                <Icon name="notifications-outline" size={22} color={Colors.textPrimary} />
                <View style={styles.bellDot} />
              </TouchableOpacity>
            </View>

            {/* Search bar */}
            <View style={styles.search}>
              <Icon name="search" size={20} color={Colors.textTertiary} />
              <Text style={styles.searchPlaceholder}>Search ground or location</Text>
              <TouchableOpacity style={styles.filterBtn} activeOpacity={0.7}>
                <Icon name="options-outline" size={18} color={Colors.primary} />
              </TouchableOpacity>
            </View>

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
      />
    </View>
  );
}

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
  filterBtn: { width: 34, height: 34, borderRadius: BorderRadius.md, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },

  chips: { paddingBottom: Spacing[5], paddingRight: Spacing[4] },
});
