import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import type { OwnerScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon, IconName } from '../../../components/ui/Icon';
import { Avatar } from '../../../components/ui/Avatar';
import { SectionLabel } from '../../../components/ui/SectionLabel';
import { useAuthStore } from '../../../store/authStore';
import { ownerStats, venues } from '../../../services/mockData';

type Props = OwnerScreenProps<'OwnerDashboard'>;

function StatCard({ icon, value, label, accent }: { icon: IconName; value: string; label: string; accent?: boolean }) {
  return (
    <View style={[styles.stat, accent && styles.statAccent]}>
      <View style={[styles.statIcon, accent && styles.statIconAccent]}>
        <Icon name={icon} size={18} color={accent ? Colors.white : Colors.primary} />
      </View>
      <Text style={[styles.statValue, accent && styles.statValueAccent]}>{value}</Text>
      <Text style={[styles.statLabel, accent && styles.statLabelAccent]}>{label}</Text>
    </View>
  );
}

export default function OwnerDashboardScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const setRole = useAuthStore((s) => s.setRole);
  const venue = venues[0];

  return (
    <View style={styles.screen}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: insets.top + Spacing[2], paddingHorizontal: Spacing[5], paddingBottom: Spacing[10] }}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Dashboard</Text>
            <Text style={styles.venueName}>{venue.name}</Text>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity style={styles.switchBtn} onPress={() => setRole('player')}>
              <Icon name="swap-horizontal" size={16} color={Colors.primary} />
              <Text style={styles.switchText}>Player</Text>
            </TouchableOpacity>
            <Avatar name="Akifur Rahman" size={40} />
          </View>
        </View>

        {/* Weekly revenue hero */}
        <LinearGradient colors={[Colors.gradientStart, Colors.gradientEnd]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
          <Text style={styles.heroLabel}>REVENUE THIS WEEK</Text>
          <Text style={styles.heroValue}>৳{ownerStats.weekRevenue.toLocaleString()}</Text>
          <View style={styles.heroFoot}>
            <Icon name="trending-up" size={15} color={Colors.white} />
            <Text style={styles.heroFootText}>{ownerStats.weekBookings} bookings · {Math.round(ownerStats.occupancy * 100)}% occupancy</Text>
          </View>
        </LinearGradient>

        {/* Today stats */}
        <SectionLabel style={styles.section}>Today</SectionLabel>
        <View style={styles.statRow}>
          <StatCard icon="cash-outline" value={`৳${ownerStats.todayRevenue.toLocaleString()}`} label="Revenue" />
          <StatCard icon="calendar-outline" value={`${ownerStats.todayBookings}`} label="Bookings" />
          <StatCard icon="grid-outline" value={`${ownerStats.activePitches}`} label="Pitches" />
        </View>

        {/* Quick actions */}
        <SectionLabel style={styles.section}>Quick Actions</SectionLabel>
        <View style={styles.actionRow}>
          <TouchableOpacity style={styles.action} onPress={() => navigation.navigate('SlotManagement', { venueId: venue.venueId })}>
            <View style={styles.actionIcon}><Icon name="time-outline" size={22} color={Colors.primary} /></View>
            <Text style={styles.actionText}>Manage Slots</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.action} onPress={() => navigation.navigate('AddGround')}>
            <View style={styles.actionIcon}><Icon name="add-circle-outline" size={22} color={Colors.primary} /></View>
            <Text style={styles.actionText}>Add Ground</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.action} onPress={() => navigation.navigate('EditGround', { venueId: venue.venueId })}>
            <View style={styles.actionIcon}><Icon name="create-outline" size={22} color={Colors.primary} /></View>
            <Text style={styles.actionText}>Edit Ground</Text>
          </TouchableOpacity>
        </View>

        {/* Recent bookings */}
        <SectionLabel style={styles.section}>Recent Bookings</SectionLabel>
        <View style={styles.recent}>
          {ownerStats.recent.map((r, i) => (
            <View key={r.id} style={[styles.recentRow, i < ownerStats.recent.length - 1 && styles.recentGap]}>
              <View style={styles.recentIcon}><Icon name="football" size={16} color={Colors.primary} /></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.recentName}>{r.player}</Text>
                <Text style={styles.recentMeta}>{r.pitch} · {r.time}</Text>
              </View>
              <Text style={styles.recentAmount}>৳{r.amount.toLocaleString()}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing[5] },
  greeting: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textTertiary },
  venueName: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.xl, color: Colors.textPrimary, letterSpacing: -0.4 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2] },
  switchBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Colors.primaryLight, borderRadius: BorderRadius.full, paddingHorizontal: Spacing[3], paddingVertical: Spacing[2] },
  switchText: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.xs, color: Colors.primary },

  hero: { borderRadius: BorderRadius['3xl'], padding: Spacing[6] },
  heroLabel: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.xs, color: 'rgba(255,255,255,0.8)', letterSpacing: 1.4 },
  heroValue: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['4xl'], color: Colors.white, marginTop: Spacing[1] },
  heroFoot: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: Spacing[3] },
  heroFootText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.white },

  section: { marginTop: Spacing[6], marginBottom: Spacing[3] },
  statRow: { flexDirection: 'row', gap: Spacing[3] },
  stat: { flex: 1, backgroundColor: Colors.card, borderRadius: BorderRadius.xl, padding: Spacing[4] },
  statAccent: { backgroundColor: Colors.primary },
  statIcon: { width: 36, height: 36, borderRadius: BorderRadius.md, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing[2] },
  statIconAccent: { backgroundColor: 'rgba(255,255,255,0.2)' },
  statValue: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.lg, color: Colors.textPrimary },
  statValueAccent: { color: Colors.white },
  statLabel: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.xs, color: Colors.textSecondary, marginTop: 1 },
  statLabelAccent: { color: 'rgba(255,255,255,0.85)' },

  actionRow: { flexDirection: 'row', gap: Spacing[3] },
  action: { flex: 1, backgroundColor: Colors.card, borderRadius: BorderRadius.xl, padding: Spacing[4], alignItems: 'center' },
  actionIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing[2] },
  actionText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.xs, color: Colors.textPrimary, textAlign: 'center' },

  recent: { backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], padding: Spacing[4] },
  recentRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing[3] },
  recentGap: { marginBottom: Spacing[4] },
  recentIcon: { width: 38, height: 38, borderRadius: BorderRadius.lg, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  recentName: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  recentMeta: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, marginTop: 1 },
  recentAmount: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.base, color: Colors.primary },
});
