import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { OwnerScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { DataService } from '../../../services/data.service';

type Props = OwnerScreenProps<'OwnerDashboard'>;

const RECENT_SLOTS = [
  { id: '1', court: 'Court A', team: 'Team Falcons', time: '5:00 PM – 6:00 PM', paid: true,  status: 'confirmed' },
  { id: '2', court: 'Court B', team: 'Individual',   time: '6:30 PM – 7:30 PM', paid: false, status: 'pending' },
  { id: '3', court: 'Court A', team: 'Team Lions',   time: '2:00 PM – 3:00 PM', paid: true,  status: 'completed' },
];

const STATUS_STYLE: Record<string, { bg: string; text: string; label: string }> = {
  confirmed: { bg: '#E8F5EE', text: '#2D9B5A', label: 'CONFIRMED' },
  pending:   { bg: '#FFF7ED', text: '#DD6B20', label: 'PENDING' },
  completed: { bg: '#EDF2F7', text: '#718096', label: 'COMPLETED' },
};

export default function OwnerDashboardScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [stats, setStats] = useState({ weekRevenue: 0, weekBookings: 0, occupancy: 0, activePitches: 0, todayRevenue: 0, todayBookings: 0 });
  const [venueName, setVenueName] = useState('My Venue');
  const [venueId, setVenueId] = useState('');

  useEffect(() => {
    DataService.getOwnerStats().then((d) => {
      setStats({ weekRevenue: d.weekRevenue ?? 0, weekBookings: d.weekBookings ?? 0, occupancy: d.occupancy ?? 0, activePitches: d.activePitches ?? 0, todayRevenue: d.todayRevenue ?? 0, todayBookings: d.todayBookings ?? 0 });
    }).catch(() => {});
    DataService.getOwnerVenues().then((v) => {
      if (v.length > 0) { setVenueName(v[0].name); setVenueId(v[0].venueId ?? v[0]._id ?? ''); }
    }).catch(() => {});
  }, []);

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + Spacing[3], paddingBottom: insets.bottom + Spacing[8] }}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.headerVenue}>{venueName} · Today</Text>
            <Text style={styles.headerGreeting}>Welcome back, Rakib</Text>
          </View>
          <View style={styles.headerRight}>
            <View style={styles.avatarWrap}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>R</Text>
              </View>
              <View style={styles.avatarDot} />
            </View>
            <TouchableOpacity style={styles.bellBtn} activeOpacity={0.7}>
              <Icon name="notifications-outline" size={22} color={Colors.textPrimary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Live status bar */}
        <View style={styles.liveRow}>
          <View style={styles.pulseDot} />
          <Text style={styles.liveText}>
            {stats.activePitches} Active Courts · {Math.round(stats.occupancy * 100)}% Occupancy · Next: 20m
          </Text>
        </View>

        {/* Stat cards row */}
        <View style={styles.statsRow}>
          {/* Bookings Today */}
          <View style={[styles.statCard, { flex: 1.45 }]}>
            <View style={styles.statCardTop}>
              <View>
                <Text style={styles.statCardLabel}>Bookings Today</Text>
                <Text style={styles.statCardNum}>12</Text>
              </View>
              <View style={styles.statIcon}>
                <Icon name="football" size={22} color={Colors.primary} />
              </View>
            </View>
            <View style={styles.statusChipRow}>
              <View style={styles.statusChip}>
                <Text style={styles.statusChipText}>2 Remaining</Text>
              </View>
              <View style={[styles.statusChip, styles.chipGreen]}>
                <Text style={[styles.statusChipText, styles.chipGreenText]}>8 Confirmed</Text>
              </View>
              <View style={[styles.statusChip, styles.chipAmber]}>
                <Text style={[styles.statusChipText, styles.chipAmberText]}>4 Pending</Text>
              </View>
            </View>
          </View>

          {/* Today Revenue */}
          <View style={[styles.statCard, { flex: 1 }]}>
            <View style={styles.statCardTop}>
              <View>
                <Text style={styles.statCardLabel}>Today's Revenue</Text>
                <Text style={styles.statCardRevenue}>৳{stats.todayRevenue.toLocaleString()}</Text>
              </View>
              <View style={styles.statIconPrimary}>
                <Icon name="wallet" size={20} color="#fff" />
              </View>
            </View>
          </View>
        </View>

        {/* Pending Payments row */}
        <View style={styles.pendingRow}>
          <View style={styles.pendingLeft}>
            <Icon name="warning" size={18} color="#DD6B20" />
            <Text style={styles.pendingLabel}>Pending Payments</Text>
          </View>
          <Text style={styles.pendingAmount}>৳3,200</Text>
        </View>

        {/* CTA: Add New Booking */}
        <TouchableOpacity
          style={styles.addBookingBtn}
          activeOpacity={0.85}
          onPress={() => navigation.navigate('ManualBooking', {
            slotTime: '18:00 – 19:00', date: 'Today', pitchName: 'Court A',
          })}
        >
          <Icon name="add-circle" size={20} color="#fff" />
          <Text style={styles.addBookingText}>Add New Booking</Text>
        </TouchableOpacity>

        {/* Action buttons */}
        <View style={styles.actionRow}>
          <TouchableOpacity
            style={styles.actionBtn}
            activeOpacity={0.8}
            onPress={() => navigation.navigate('SlotManagement', { venueId: venueId || 'default' })}
          >
            <Icon name="time" size={18} color={Colors.primary} />
            <Text style={styles.actionBtnText}>Manage Slots</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionBtn}
            activeOpacity={0.8}
            onPress={() => navigation.navigate('BookingHistory')}
          >
            <Icon name="list" size={18} color={Colors.primary} />
            <Text style={styles.actionBtnText}>Booking History</Text>
          </TouchableOpacity>
        </View>

        {/* Recent Slots */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Slots</Text>
          <TouchableOpacity onPress={() => navigation.navigate('BookingHistory')} activeOpacity={0.7}>
            <Text style={styles.viewAll}>View All</Text>
          </TouchableOpacity>
        </View>

        {RECENT_SLOTS.map((slot) => {
          const s = STATUS_STYLE[slot.status];
          return (
            <View key={slot.id} style={styles.slotCard}>
              <View style={styles.slotIcon}>
                <Icon name="football" size={18} color={Colors.primary} />
              </View>
              <View style={styles.slotInfo}>
                <Text style={styles.slotCourtTeam}>{slot.court} · {slot.team}</Text>
                <Text style={styles.slotTime}>{slot.time} · {slot.paid ? 'Paid' : 'Unpaid'}</Text>
              </View>
              <View style={[styles.statusBadge, { backgroundColor: s.bg }]}>
                <Text style={[styles.statusBadgeText, { color: s.text }]}>{s.label}</Text>
              </View>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  header: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', paddingHorizontal: Spacing[5], marginBottom: Spacing[3] },
  headerLeft: { flex: 1 },
  headerVenue: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, marginBottom: 2 },
  headerGreeting: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['2xl'], color: Colors.textPrimary, letterSpacing: -0.4 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2], marginLeft: Spacing[3] },
  avatarWrap: { position: 'relative' },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.lg, color: '#fff' },
  avatarDot: { position: 'absolute', bottom: 2, right: 2, width: 10, height: 10, borderRadius: 5, backgroundColor: '#2ECC71', borderWidth: 2, borderColor: Colors.pageBg },
  bellBtn: { width: 44, height: 44, borderRadius: BorderRadius.lg, backgroundColor: Colors.card, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },

  liveRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2], marginHorizontal: Spacing[5], marginBottom: Spacing[4], backgroundColor: Colors.primaryLight, borderRadius: BorderRadius.xl, paddingHorizontal: Spacing[4], paddingVertical: Spacing[2] },
  pulseDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.primary },
  liveText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.primary, flex: 1 },

  statsRow: { flexDirection: 'row', gap: Spacing[3], paddingHorizontal: Spacing[5], marginBottom: Spacing[3] },
  statCard: { backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], padding: Spacing[4], shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 12, elevation: 3 },
  statCardTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: Spacing[3] },
  statCardLabel: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.xs, color: Colors.textSecondary, letterSpacing: 0.4, marginBottom: 4 },
  statCardNum: { fontFamily: Typography.Fonts.displayBold, fontSize: 34, color: Colors.textPrimary, letterSpacing: -0.8 },
  statCardRevenue: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.xl, color: Colors.primary, letterSpacing: -0.4, marginTop: 4 },
  statIcon: { width: 40, height: 40, borderRadius: BorderRadius.xl, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  statIconPrimary: { width: 40, height: 40, borderRadius: BorderRadius.xl, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  statusChipRow: { flexDirection: 'row', gap: Spacing[1], flexWrap: 'wrap' },
  statusChip: { borderRadius: BorderRadius.full, backgroundColor: '#F7FAFC', paddingHorizontal: Spacing[2], paddingVertical: 2 },
  chipGreen: { backgroundColor: '#E8F5EE' },
  chipAmber: { backgroundColor: '#FFF7ED' },
  statusChipText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: 10, color: Colors.textSecondary },
  chipGreenText: { color: '#2D9B5A' },
  chipAmberText: { color: '#DD6B20' },

  pendingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginHorizontal: Spacing[5], marginBottom: Spacing[4], backgroundColor: '#FFF7ED', borderRadius: BorderRadius.xl, paddingHorizontal: Spacing[4], paddingVertical: Spacing[3] },
  pendingLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2] },
  pendingLabel: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: '#92400E' },
  pendingAmount: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.base, color: '#DD6B20' },

  addBookingBtn: { marginHorizontal: Spacing[5], marginBottom: Spacing[3], backgroundColor: Colors.primary, borderRadius: BorderRadius['2xl'], height: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing[2], shadowColor: Colors.primary, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 16, elevation: 6 },
  addBookingText: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.base, color: '#fff', letterSpacing: 0.2 },

  actionRow: { flexDirection: 'row', gap: Spacing[3], marginHorizontal: Spacing[5], marginBottom: Spacing[5] },
  actionBtn: { flex: 1, backgroundColor: Colors.card, borderRadius: BorderRadius.xl, height: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing[2], borderWidth: 1, borderColor: Colors.border, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 8, elevation: 1 },
  actionBtnText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.primary },

  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing[5], marginBottom: Spacing[3] },
  sectionTitle: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.lg, color: Colors.textPrimary },
  viewAll: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.primary },

  slotCard: { flexDirection: 'row', alignItems: 'center', marginHorizontal: Spacing[5], marginBottom: Spacing[3], backgroundColor: Colors.card, borderRadius: BorderRadius.xl, padding: Spacing[4], shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 8, elevation: 1 },
  slotIcon: { width: 40, height: 40, borderRadius: BorderRadius.xl, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginRight: Spacing[3] },
  slotInfo: { flex: 1 },
  slotCourtTeam: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary, marginBottom: 2 },
  slotTime: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary },
  statusBadge: { borderRadius: BorderRadius.full, paddingHorizontal: Spacing[2], paddingVertical: 3 },
  statusBadgeText: { fontFamily: Typography.Fonts.bodyBold, fontSize: 10, letterSpacing: 0.4 },
});
