import React, { useState } from 'react';
import { View, Text, Image, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { PlayerExploreScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon, IconName } from '../../../components/ui/Icon';
import { Button } from '../../../components/ui/Button';
import { Chip } from '../../../components/ui/Chip';
import { Avatar } from '../../../components/ui/Avatar';
import { SectionLabel } from '../../../components/ui/SectionLabel';
import { useAuthStore } from '../../../store/authStore';
import { BrandAssets } from '../../../theme/brand';

type Props = PlayerExploreScreenProps<'Explore'>;

const TYPES = ['All Types', '5v5', '7v7', '11v11'] as const;

function SelectorRow({ label, value, icon }: { label: string; value: string; icon: IconName }) {
  return (
    <TouchableOpacity activeOpacity={0.7} style={styles.selector}>
      <View style={{ flex: 1 }}>
        <SectionLabel>{label}</SectionLabel>
        <Text style={styles.selectorValue}>{value}</Text>
      </View>
      <Icon name={icon} size={20} color={Colors.textSecondary} />
    </TouchableOpacity>
  );
}

export default function ExploreScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { user } = useAuthStore();
  const [type, setType] = useState<string>('All Types');

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + Spacing[2], paddingHorizontal: Spacing[5], paddingBottom: Spacing[10] }}
        showsVerticalScrollIndicator={false}
      >
        {/* Brand bar */}
        <View style={styles.brandRow}>
          <View style={styles.brand}>
            <Image source={BrandAssets.mark} style={styles.brandMark} />
            <Text style={styles.brandText}>Eturf</Text>
          </View>
          <Avatar name={user?.name ?? ''} size={40} />
        </View>

        {/* Hero */}
        <Text style={styles.title}>Find your pitch.</Text>
        <Text style={styles.subtitle}>Search premium grounds in your area.</Text>

        {/* Search panel */}
        <View style={styles.panel}>
          <View style={styles.searchField}>
            <Icon name="search" size={20} color={Colors.textTertiary} />
            <Text style={styles.searchPlaceholder}>Search by ground name or location</Text>
          </View>
          <SelectorRow label="Location" value="Select Area" icon="location-outline" />
          <SelectorRow label="Date"     value="Today"       icon="calendar-outline" />
          <SelectorRow label="Time"     value="Any time"    icon="time-outline" />

          <Button
            label="Search Grounds"
            onPress={() => navigation.navigate('GroundDetails', { venueId: 'v-bashundhara' })}
            size="lg"
            rightIcon={<Icon name="arrow-forward" size={20} color={Colors.white} />}
            style={{ marginTop: Spacing[2] }}
          />
        </View>

        {/* Type chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {TYPES.map((t) => (
            <Chip
              key={t}
              label={t}
              active={type === t}
              icon={t === 'All Types' ? 'football-outline' : undefined}
              onPress={() => setType(t)}
              style={{ marginRight: Spacing[2] }}
            />
          ))}
        </ScrollView>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  brandRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing[6] },
  brand:    { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brandMark:{ width: 32, height: 32, borderRadius: BorderRadius.md },
  brandText:{ fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.xl, color: Colors.primary, letterSpacing: -0.5 },

  title:    { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['4xl'], color: Colors.textPrimary, letterSpacing: -1, marginBottom: Spacing[1] },
  subtitle: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.md, color: Colors.textSecondary, marginBottom: Spacing[6] },

  panel: { backgroundColor: Colors.sectionBg, borderRadius: BorderRadius['2xl'], padding: Spacing[4], gap: Spacing[3] },
  searchField: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing[2],
    backgroundColor: Colors.card, borderRadius: BorderRadius.lg, paddingHorizontal: Spacing[4], height: 56,
  },
  searchPlaceholder: { flex: 1, fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.base, color: Colors.textTertiary },
  selector: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.card, borderRadius: BorderRadius.lg,
    paddingHorizontal: Spacing[4], paddingVertical: Spacing[3], minHeight: 60,
  },
  selectorValue: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.md, color: Colors.textPrimary, marginTop: 2 },

  chips: { paddingVertical: Spacing[6], paddingRight: Spacing[4] },
});
