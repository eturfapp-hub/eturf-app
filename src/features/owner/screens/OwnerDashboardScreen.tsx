import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { OwnerScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';
import { DataService } from '../../../services/data.service';
import { ErrorState } from '../../../components/shared/ErrorState';
import { errorMessage } from '../../../utils/errors';
import { useNotificationStore } from '../../../store/notificationStore';
import type { Booking } from '../../../types/models';
import { ManualBookingModal } from '../components/ManualBookingModal';
import { formatTaka } from '../../../utils/money';

type Props = OwnerScreenProps<'OwnerDashboard'>;

const STATUS_STYLE: Record<string, { bg: string; text: string; label: string }> = {
  confirmed: { bg: '#E8F5EE', text: '#237A46', label: 'CONFIRMED' },
  pending_payment: { bg: '#FFF7ED', text: '#B5581A', label: 'PENDING' },
  completed: { bg: '#EDF2F7', text: '#4A5568', label: 'COMPLETED' },
  cancelled: { bg: '#FFF5F5', text: '#C53030', label: 'CANCELLED' },
};

function fmtTime(t?: string) {
  if (!t) return '';
  const h = parseInt(t.split(':')[0], 10);
  return `${String(h > 12 ? h - 12 : h).padStart(2, '0')}:00 ${h >= 12 ? 'PM' : 'AM'}`;
}

export default function OwnerDashboardScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  // Revenue is null when the server withholds it (staff without view_financials); it is shown as a dash, never as 0.
  const [stats, setStats] = useState<{ todayBookings: number; todayRevenue: number | null; weekBookings: number; weekRevenue: number | null; occupancyRate: number; totalVenues: number }>({ todayBookings: 0, todayRevenue: 0, weekBookings: 0, weekRevenue: 0, occupancyRate: 0, totalVenues: 0 });
  const [recentBookings, setRecentBookings] = useState<Booking[]>([]);
  const [userName, setUserName] = useState('');
  const [venueName, setVenueName] = useState('My Venue');
  const [venueId, setVenueId] = useState('');
  const [manualBookingModalOpen, setManualBookingModalOpen] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const unreadCount = useNotificationStore((s) => s.unreadCount);

  const refreshDashboard = () => {
    setRefreshError(null);
    DataService.getOwnerStats()
      .then((d) => {
        setStats({
          todayBookings: d.today?.bookings ?? 0,
          todayRevenue: d.today?.revenue ?? null,
          weekBookings: d.week?.bookings ?? 0,
          weekRevenue: d.week?.revenue ?? null,
          occupancyRate: d.occupancyRate ?? 0,
          totalVenues: d.totalVenues ?? 0,
        });
      })
      .catch((e) => setRefreshError(errorMessage(e, 'Could not refresh your numbers.')));
    DataService.getOwnerRecentBookings()
      .then(setRecentBookings)
      .catch((e) => setRefreshError(errorMessage(e, 'Could not refresh your recent bookings.')));
  };

  const loadDashboard = () => {
    setLoadError(null);
    setLoading(true);
    Promise.all([
      DataService.getOwnerStats().then((d) => {
        setStats({
          todayBookings: d.today?.bookings ?? 0,
          todayRevenue: d.today?.revenue ?? null,
          weekBookings: d.week?.bookings ?? 0,
          weekRevenue: d.week?.revenue ?? null,
          occupancyRate: d.occupancyRate ?? 0,
          totalVenues: d.totalVenues ?? 0,
        });
      }),
      DataService.getOwnerRecentBookings().then(setRecentBookings),
      DataService.getCurrentUser().then((u) => setUserName(u.name ?? '')),
      DataService.getOwnerVenues().then((v) => {
        if (v.length > 0) { setVenueName(v[0].name); setVenueId(v[0].venueId ?? ''); }
      }),
    ])
      .catch((e) => setLoadError(errorMessage(e, 'Could not load your dashboard.')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading) {
    return (
      <View style={styles.screen}>
        <LoadingSpinner fullScreen message="Loading dashboard..." />
      </View>
    );
  }

  if (loadError) {
    return (
      <View style={[styles.screen, { justifyContent: 'center' }]}>
        <ErrorState message={loadError} onRetry={loadDashboard} />
      </View>
    );
  }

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
            <Text style={styles.headerGreeting}>Welcome back{userName ? `, ${userName}` : ''}</Text>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'} style={styles.bellBtn} activeOpacity={0.7} onPress={() => navigation.navigate('OwnerNotifications')}>
              <Icon name="notifications-outline" size={22} color={Colors.textPrimary} />
              {unreadCount > 0 && <View style={styles.bellDot} />}
            </TouchableOpacity>
          </View>
        </View>

        {refreshError ? <ErrorState message={refreshError} onRetry={refreshDashboard} /> : null}

        {/* Live status bar */}
        <View style={styles.liveRow}>
          <View style={styles.pulseDot} />
          <Text style={styles.liveText}>
            {stats.totalVenues} {stats.totalVenues === 1 ? 'Venue' : 'Venues'} · {stats.occupancyRate}% Occupancy
          </Text>
        </View>

        {/* 4 KPI Cards Grid (Matching Web Dashboard) */}
        <View style={styles.kpiGrid}>
          {/* Card 1: Bookings Today */}
          <View style={styles.kpiCard}>
            <View style={styles.kpiHeader}>
              <Text style={styles.kpiLabel} numberOfLines={1}>Bookings Today</Text>
              <View style={[styles.kpiIconBox, { backgroundColor: Colors.primaryLight }]}>
                <Icon name="football" size={16} color={Colors.primary} />
              </View>
            </View>
            <Text style={styles.kpiValue}>{stats.todayBookings}</Text>
            <Text style={styles.kpiFootnote}>Active today</Text>
          </View>

          {/* Card 2: Today Revenue */}
          <View style={styles.kpiCard}>
            <View style={styles.kpiHeader}>
              <Text style={styles.kpiLabel} numberOfLines={1}>Revenue Today</Text>
              <View style={[styles.kpiIconBox, { backgroundColor: '#E8F5EE' }]}>
                <Icon name="wallet" size={16} color="#237A46" />
              </View>
            </View>
            <Text style={[styles.kpiValue, { color: '#237A46' }]}>{formatTaka(stats.todayRevenue)}</Text>
            <Text style={styles.kpiFootnote}>{stats.todayRevenue === null ? 'Not available for your role' : 'Settled payout'}</Text>
          </View>

          {/* Card 3: Weekly Revenue */}
          <View style={styles.kpiCard}>
            <View style={styles.kpiHeader}>
              <Text style={styles.kpiLabel} numberOfLines={1}>Week Revenue</Text>
              <View style={[styles.kpiIconBox, { backgroundColor: '#EEF2FF' }]}>
                <Icon name="trending-up" size={16} color="#4F46E5" />
              </View>
            </View>
            <Text style={[styles.kpiValue, { color: '#4F46E5' }]}>{formatTaka(stats.weekRevenue)}</Text>
            <Text style={styles.kpiFootnote}>{stats.weekBookings} slots booked</Text>
          </View>

          {/* Card 4: Occupancy Rate */}
          <View style={styles.kpiCard}>
            <View style={styles.kpiHeader}>
              <Text style={styles.kpiLabel} numberOfLines={1}>Occupancy</Text>
              <View style={[styles.kpiIconBox, { backgroundColor: '#FEF3C7' }]}>
                <Icon name="pie-chart" size={16} color="#D97706" />
              </View>
            </View>
            <Text style={[styles.kpiValue, { color: '#D97706' }]}>{stats.occupancyRate}%</Text>
            <Text style={styles.kpiFootnote}>Across grounds</Text>
          </View>
        </View>

        {/* CTA: Add New Booking */}
        <TouchableOpacity
          style={styles.addBookingBtn}
          activeOpacity={0.85}
          onPress={() => setManualBookingModalOpen(true)}
        >
          <Icon name="add-circle" size={20} color="#fff" />
          <Text style={styles.addBookingText}>Add New Booking</Text>
        </TouchableOpacity>

        {/* Action buttons */}
        <View style={styles.actionRow}>
          <TouchableOpacity
            style={styles.actionBtn}
            activeOpacity={0.8}
            onPress={() => venueId && navigation.navigate('SlotManagement', { venueId })}
            disabled={!venueId}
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
            <Text style={styles.actionBtnText}>Bookings</Text>
          </TouchableOpacity>
        </View>

        {/* Recent Slots */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Slots</Text>
          <TouchableOpacity onPress={() => navigation.navigate('BookingHistory')} activeOpacity={0.7}>
            <Text style={styles.viewAll}>View All</Text>
          </TouchableOpacity>
        </View>

        {recentBookings.length === 0 ? (
          <Text style={styles.emptyText}>No bookings yet.</Text>
        ) : (
          recentBookings.map((b, idx) => {
            const s = STATUS_STYLE[b.status] ?? STATUS_STYLE.completed;
            const itemKey = b.bookingId ?? (b as any)._id ?? b.bookingRef ?? `recent-${idx}`;
            return (
              <View key={itemKey} style={styles.slotCard}>
                <View style={styles.slotIcon}>
                  <Icon name="football" size={18} color={Colors.primary} />
                </View>
                <View style={styles.slotInfo}>
                  <Text style={styles.slotCourtTeam}>{b.pitchName} · {b.teamName ?? 'Player Booking'}</Text>
                  <Text style={styles.slotTime}>{fmtTime(b.startTime)} - {fmtTime(b.endTime)} · {b.paymentStatus === 'paid' ? 'Paid' : 'Unpaid'}</Text>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: s.bg }]}>
                  <Text style={[styles.statusBadgeText, { color: s.text }]}>{s.label}</Text>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* Manual Booking Modal */}
      <ManualBookingModal
        visible={manualBookingModalOpen}
        onClose={() => setManualBookingModalOpen(false)}
        venueId={venueId}
        onSuccess={(_booking, summary) => {
          refreshDashboard();
          navigation.navigate('ManualBookingSuccess', summary);
        }}
      />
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
  bellBtn: { width: 44, height: 44, borderRadius: BorderRadius.lg, backgroundColor: Colors.card, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  bellDot: { position: 'absolute', top: 10, right: 11, width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.error, borderWidth: 1.5, borderColor: Colors.card },

  liveRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2], marginHorizontal: Spacing[5], marginBottom: Spacing[4], backgroundColor: Colors.primaryLight, borderRadius: BorderRadius.xl, paddingHorizontal: Spacing[4], paddingVertical: Spacing[2] },
  pulseDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.primary },
  liveText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.primary, flex: 1 },

  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing[2.5],
    paddingHorizontal: Spacing[5],
    marginBottom: Spacing[4],
  },
  kpiCard: {
    width: '48%',
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    padding: Spacing[3],
    borderWidth: 1,
    borderColor: Colors.borderLight,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  kpiHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing[2],
  },
  kpiLabel: {
    fontFamily: Typography.Fonts.bodyMedium,
    fontSize: 11,
    color: Colors.textSecondary,
    flex: 1,
    marginRight: 4,
  },
  kpiIconBox: {
    width: 28,
    height: 28,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiValue: {
    fontFamily: Typography.Fonts.displayBold,
    fontSize: Typography.fontSize.xl,
    color: Colors.textPrimary,
    letterSpacing: -0.3,
  },
  kpiFootnote: {
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: 10,
    color: Colors.textTertiary,
    marginTop: 2,
  },
  statusChipRow: { flexDirection: 'row', gap: Spacing[1], flexWrap: 'wrap' },
  statusChip: { borderRadius: BorderRadius.full, backgroundColor: '#F7FAFC', paddingHorizontal: Spacing[2], paddingVertical: 2 },
  chipGreen: { backgroundColor: '#E8F5EE' },
  chipAmber: { backgroundColor: '#FFF7ED' },
  statusChipText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: 10, color: Colors.textSecondary },
  chipGreenText: { color: '#237A46' },
  chipAmberText: { color: '#B5581A' },

  pendingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginHorizontal: Spacing[5], marginBottom: Spacing[4], backgroundColor: '#FFF7ED', borderRadius: BorderRadius.xl, paddingHorizontal: Spacing[4], paddingVertical: Spacing[3] },
  pendingLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2] },
  pendingLabel: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: '#92400E' },
  pendingAmount: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.base, color: '#B5581A' },

  addBookingBtn: { marginHorizontal: Spacing[5], marginBottom: Spacing[3], backgroundColor: Colors.primary, borderRadius: BorderRadius['2xl'], height: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing[2], shadowColor: Colors.primary, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 16, elevation: 6 },
  addBookingText: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.base, color: '#fff', letterSpacing: 0.2 },

  actionRow: { flexDirection: 'row', gap: Spacing[3], marginHorizontal: Spacing[5], marginBottom: Spacing[5] },
  actionBtn: { flex: 1, backgroundColor: Colors.card, borderRadius: BorderRadius.xl, height: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing[2], borderWidth: 1, borderColor: Colors.border, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 8, elevation: 1 },
  actionBtnText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.primary },

  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing[5], marginBottom: Spacing[3] },
  sectionTitle: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.lg, color: Colors.textPrimary },
  viewAll: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.primary },
  emptyText: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textTertiary, textAlign: 'center', paddingVertical: Spacing[4] },

  slotCard: { flexDirection: 'row', alignItems: 'center', marginHorizontal: Spacing[5], marginBottom: Spacing[3], backgroundColor: Colors.card, borderRadius: BorderRadius.xl, padding: Spacing[4], shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 8, elevation: 1 },
  slotIcon: { width: 40, height: 40, borderRadius: BorderRadius.xl, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginRight: Spacing[3] },
  slotInfo: { flex: 1 },
  slotCourtTeam: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary, marginBottom: 2 },
  slotTime: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary },
  statusBadge: { borderRadius: BorderRadius.full, paddingHorizontal: Spacing[2], paddingVertical: 3 },
  statusBadgeText: { fontFamily: Typography.Fonts.bodyBold, fontSize: 10, letterSpacing: 0.4 },
});
