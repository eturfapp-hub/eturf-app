import React, { useState } from 'react';
import { View, Text, ScrollView, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon, IconName } from '../../../components/ui/Icon';
import { Button } from '../../../components/ui/Button';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { SectionLabel } from '../../../components/ui/SectionLabel';
import { MAX_REVIEW_PHOTOS } from '../../../constants';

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
        <TouchableOpacity key={n} onPress={() => onChange(n)} hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}>
          <Icon name={n <= value ? 'star' : 'star-outline'} size={26} color={n <= value ? '#F5A623' : Colors.border} />
        </TouchableOpacity>
      ))}
    </View>
  );
}

export default function RateMatchScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const [ratings, setRatings] = useState<Record<string, number>>(
    Object.fromEntries(CATEGORIES.map((c) => [c.key, 0])),
  );
  const [comment, setComment] = useState('');

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader title="Rate Your Match" onBack={() => navigation.goBack()} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: Spacing[5], paddingBottom: Spacing[10] }}>
        {/* Match summary */}
        <View style={styles.summary}>
          <View style={{ flex: 1 }}>
            <Text style={styles.venueName}>Bashundhara Turf Arena</Text>
            <Text style={styles.matchMeta}>5v5 Match · Fri, 12 Oct</Text>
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
        <TextInput
          value={comment}
          onChangeText={setComment}
          placeholder="How was the match? Tell other players..."
          placeholderTextColor={Colors.textTertiary}
          multiline
          style={styles.comment}
        />

        {/* Photos */}
        <SectionLabel style={styles.section}>Match Highlights (optional)</SectionLabel>
        <View style={styles.photoRow}>
          {Array.from({ length: MAX_REVIEW_PHOTOS }).map((_, i) => (
            <TouchableOpacity key={i} style={styles.photoTile} activeOpacity={0.7}>
              <Icon name="camera-outline" size={22} color={Colors.textTertiary} />
              <Text style={styles.photoHint}>Add</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + Spacing[3] }]}>
        <Button label="Submit Review" size="lg" onPress={() => navigation.goBack()} />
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
  photoHint: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.xs, color: Colors.textTertiary },

  bottomBar: { backgroundColor: Colors.card, paddingHorizontal: Spacing[5], paddingTop: Spacing[3], shadowColor: Colors.textPrimary, shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.05, shadowRadius: 16, elevation: 8 },
});
