import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { SectionLabel } from '../../../components/ui/SectionLabel';
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';
import { DataService } from '../../../services/data.service';
import { ErrorState } from '../../../components/shared/ErrorState';
import { errorMessage } from '../../../utils/errors';
import type { MilestonesResponse } from '../../../types/models';

export default function PointsScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const [data, setData] = useState<MilestonesResponse | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const loadMilestones = () => {
    setLoadError(null);
    DataService.getMilestones().then(setData).catch((e) => setLoadError(errorMessage(e, 'Could not load your points.')));
  };
  useEffect(loadMilestones, []);

  if (!data) {
    return (
      <View style={styles.screen}>
        <View style={{ paddingTop: insets.top }}>
          <ScreenHeader title="Points & Milestones" onBack={() => navigation.goBack()} />
        </View>
        {loadError ? (
          <View style={{ flex: 1, justifyContent: 'center' }}>
            <ErrorState message={loadError} onRetry={loadMilestones} />
          </View>
        ) : (
          <LoadingSpinner fullScreen message="Loading points & milestones..." />
        )}
      </View>
    );
  }

  const points = data.points ?? 0;
  const totalBookings = data.totalBookings ?? 0;
  const tiers = data.tiers ?? [];
  const next = data.nextTier ?? null;
  const progress = next ? Math.min(1, points / next.minPoints) : 1;

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader title="Points & Milestones" onBack={() => navigation.goBack()} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: Spacing[5], paddingBottom: Spacing[10] }}>
        {/* Points hero */}
        <LinearGradient colors={[Colors.gradientStart, Colors.gradientEnd]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
          <Icon name="trophy" size={120} color="rgba(255,255,255,0.12)" style={styles.heroWatermark} />
          <Text style={styles.heroLabel}>YOUR POINTS</Text>
          <Text style={styles.heroPoints}>{points.toLocaleString()}</Text>
          {next && (
            <View style={styles.progressWrap}>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
              </View>
              <Text style={styles.progressText}>{Math.max(0, next.minPoints - points)} pts to {next.tier}</Text>
            </View>
          )}
        </LinearGradient>

        {/* Milestones */}
        <SectionLabel style={styles.section}>Milestone Tiers</SectionLabel>
        <View style={styles.list}>
          {tiers.map((m, i) => {
            const reached = points >= m.minPoints && totalBookings >= m.minBookings;
            return (
              <View key={m.tier} style={[styles.tier, i < tiers.length - 1 && styles.tierGap]}>
                <View style={[styles.tierIcon, reached ? styles.tierReached : styles.tierLocked]}>
                  <Icon name={reached ? 'checkmark' : 'lock-closed'} size={18} color={reached ? Colors.white : Colors.textTertiary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.tierName}>{m.badge} {m.tier}</Text>
                  <Text style={styles.tierReward}>{m.minPoints.toLocaleString()} pts required</Text>
                </View>
                <Text style={styles.tierPts}>{m.minBookings} bookings</Text>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  hero: { borderRadius: BorderRadius['3xl'], padding: Spacing[6], overflow: 'hidden' },
  heroWatermark: { position: 'absolute', top: -10, right: -10 },
  heroLabel: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.xs, color: 'rgba(255,255,255,0.8)', letterSpacing: 1.4 },
  heroPoints: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['5xl'], color: Colors.white, marginTop: Spacing[1] },
  progressWrap: { marginTop: Spacing[4] },
  progressTrack: { height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.25)', overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 4, backgroundColor: Colors.white },
  progressText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.white, marginTop: Spacing[2] },

  section: { marginTop: Spacing[6], marginBottom: Spacing[3] },
  list: { backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], padding: Spacing[4] },
  tier: { flexDirection: 'row', alignItems: 'center', gap: Spacing[3] },
  tierGap: { marginBottom: Spacing[4] },
  tierIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  tierReached: { backgroundColor: Colors.primary },
  tierLocked: { backgroundColor: Colors.sectionBg },
  tierName: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  tierReward: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, marginTop: 1 },
  tierPts: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.textTertiary },
});
