import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Platform,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { OwnerScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';
import { LoadMoreButton } from '../../../components/ui/LoadMoreButton';
import { DataService } from '../../../services/data.service';
import { ErrorState } from '../../../components/shared/ErrorState';
import { errorMessage } from '../../../utils/errors';
import { canCheckIn, checkInErrorMessage, todayInDhaka } from '../../../utils/checkIn';
import type { Booking } from '../../../types/models';
import { ManualBookingModal } from '../components/ManualBookingModal';
import { BookingDetailModal } from '../components/BookingDetailModal';

type Props = OwnerScreenProps<'BookingHistory'>;

// Web-matched 3 stages: 'booked' (confirmed/active), 'completed', and 'cancelled'
type StatusFilter = 'all' | 'booked' | 'completed' | 'cancelled';
type DateFilter = 'all' | 'today' | '7days';

const STATUS_CFG: Record<string, { bg: string; text: string; border: string; label: string }> = {
  booked: { bg: '#ECFDF5', text: '#059669', border: '#A7F3D0', label: 'BOOKED' },
  confirmed: { bg: '#ECFDF5', text: '#059669', border: '#A7F3D0', label: 'BOOKED' },
  pending_payment: { bg: '#ECFDF5', text: '#059669', border: '#A7F3D0', label: 'BOOKED' },
  completed: { bg: '#F3F4F6', text: '#4B5563', border: '#E5E7EB', label: 'COMPLETED' },
  cancelled: { bg: '#FEF2F2', text: '#DC2626', border: '#FECACA', label: 'CANCELLED' },
};

function isBookedStage(status?: string): boolean {
  return status === 'confirmed' || status === 'booked' || status === 'pending_payment';
}

function fmtDate(iso: string) {
  const d = new Date(`${iso}T00:00:00`);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function fmtTime(t: string) {
  const h = parseInt(t.split(':')[0], 10);
  return `${String(h > 12 ? h - 12 : h === 0 ? 12 : h).padStart(2, '0')}:00 ${h >= 12 ? 'PM' : 'AM'}`;
}

function getPlayerName(b: Booking): string {
  if (b.category === 'maintenance') return 'Maintenance Block';
  if (typeof (b as any).playerId === 'object' && (b as any).playerId?.name) {
    return (b as any).playerId.name;
  }
  if (b.playerName) return b.playerName;
  if ((b as any).player) return (b as any).player;
  if (b.teamName && b.teamName !== 'Walk-in') return b.teamName;
  if (b.phone) return `Customer (${b.phone})`;
  if (b.teamName) return b.teamName;
  return 'Walk-in Customer';
}

interface BookingCardItemProps {
  booking: Booking;
  onPress: () => void;
  /** Marks the players as arrived; only passed for a booking that can be checked in today. */
  onCheckIn?: () => void;
  checkingIn?: boolean;
}

const BookingCardItem = React.memo(({ booking, onPress, onCheckIn, checkingIn }: BookingCardItemProps) => {
  const isMaintenance = booking.category === 'maintenance';
  const cfg = STATUS_CFG[booking.status] ?? STATUS_CFG.booked;
  const isPaid = booking.paymentStatus === 'paid';
  const playerDisplayName = getPlayerName(booking);
  const bookingCode = booking.code || booking.bookingRef || booking.bookingId;
  const pitchDisplayName = booking.pitchName || (booking as any).pitch || 'Pitch';

  return (
    <TouchableOpacity
      style={styles.cardItem}
      activeOpacity={0.7}
      onPress={onPress}
    >
      {/* Top Row: Time Slot (Left) + Status & Payment (Right) - Zero Overlap */}
      <View style={styles.cardHeaderRow}>
        <View style={styles.slotGroup}>
          <Icon name="time-outline" size={14} color={Colors.primary} />
          <Text style={styles.slotTimeText}>
            {fmtTime(booking.startTime)}
            {booking.endTime ? ` – ${fmtTime(booking.endTime)}` : ''}
          </Text>
        </View>

        <View style={styles.badgeRow}>
          {isMaintenance ? (
            <View style={[styles.statusBadge, { backgroundColor: '#FEF3C7', borderColor: '#FDE68A' }]}>
              <Text style={[styles.statusBadgeText, { color: '#92400E' }]}>MAINTENANCE</Text>
            </View>
          ) : (
            <>
              <View style={[styles.statusBadge, { backgroundColor: cfg.bg, borderColor: cfg.border }]}>
                <Text style={[styles.statusBadgeText, { color: cfg.text }]}>{cfg.label}</Text>
              </View>
              <View style={[styles.payIndicator, isPaid ? styles.payIndicatorPaid : styles.payIndicatorUnpaid]}>
                <Text style={[styles.payIndicatorText, isPaid ? styles.payIndicatorTextPaid : styles.payIndicatorTextUnpaid]}>
                  {isPaid ? '● Paid' : '○ Unpaid'}
                </Text>
              </View>
            </>
          )}
        </View>
      </View>

      {/* Bottom Row: Customer & Meta (Pitch, Ref, Date) (Left) + Gross Amount & Chevron (Right) */}
      <View style={styles.cardBottomRow}>
        <View style={styles.customerInfoGroup}>
          <Text style={styles.playerNameText} numberOfLines={1}>
            {playerDisplayName}
          </Text>
          <View style={styles.subMetaRow}>
            <Text style={styles.pitchNameMeta} numberOfLines={1}>
              {pitchDisplayName}
            </Text>
            <Text style={styles.dotSep}>•</Text>
            <Text style={styles.bookingCodeText}>#{bookingCode}</Text>
            <Text style={styles.dotSep}>•</Text>
            <Text style={styles.dateMetaText}>{fmtDate(booking.date)}</Text>
          </View>
        </View>

        <View style={styles.cardRightGroup}>
          <Text style={styles.amountText}>
            {isMaintenance ? '৳0 (N/A)' : `৳${booking.totalAmount.toLocaleString()}`}
          </Text>
          <Icon name="chevron-forward" size={16} color={Colors.textTertiary} />
        </View>
      </View>

      {booking.checkedInAt ? (
        <View style={styles.checkedInRow} accessibilityLabel="Checked in">
          <Icon name="checkmark-circle" size={16} color={Colors.success} />
          <Text style={styles.checkedInText}>Checked in</Text>
        </View>
      ) : onCheckIn ? (
        <TouchableOpacity
          style={[styles.checkInBtn, checkingIn && { opacity: 0.6 }]}
          onPress={onCheckIn}
          disabled={checkingIn}
          accessibilityRole="button"
          accessibilityLabel={`Check in booking ${bookingCode}`}
        >
          <Text style={styles.checkInText}>{checkingIn ? 'Checking in…' : 'Check in'}</Text>
        </TouchableOpacity>
      ) : null}
    </TouchableOpacity>
  );
});

export default function BookingHistoryScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [dateFilter, setDateFilter] = useState<DateFilter>('all');
  const [visibleCount, setVisibleCount] = useState(15);
  const PAGE_INCREMENT = 10;

  // Detail & Action Modal state
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [showManualModal, setShowManualModal] = useState(false);

  const fetchBookings = () => {
    setLoading(true);
    setLoadError(null);
    DataService.getOwnerBookings()
      .then(setBookings)
      .catch((e) => setLoadError(errorMessage(e, 'Could not load your bookings.')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const counts = useMemo(() => {
    return {
      all: bookings.length,
      booked: bookings.filter((b) => isBookedStage(b.status)).length,
      completed: bookings.filter((b) => b.status === 'completed').length,
      cancelled: bookings.filter((b) => b.status === 'cancelled').length,
    };
  }, [bookings]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    // Bangladesh dates, not UTC: after 18:00 UTC it is already tomorrow there.
    const todayStr = todayInDhaka();
    const pastStr = todayInDhaka(new Date(Date.now() - 7 * 24 * 60 * 60 * 1000));

    return bookings.filter((b) => {
      // Query filter: ID or player name matching web
      if (q) {
        const player = getPlayerName(b).toLowerCase();
        const team = (b.teamName ?? '').toLowerCase();
        const ref = (b.code ?? b.bookingRef ?? b.bookingId ?? '').toLowerCase();
        const venue = (b.venueName ?? '').toLowerCase();
        const pitch = (b.pitchName ?? '').toLowerCase();
        if (
          !player.includes(q) &&
          !team.includes(q) &&
          !ref.includes(q) &&
          !venue.includes(q) &&
          !pitch.includes(q)
        ) {
          return false;
        }
      }

      // Status filter (strictly 3 stages: booked, completed, cancelled)
      if (statusFilter === 'booked' && !isBookedStage(b.status)) return false;
      if (statusFilter === 'completed' && b.status !== 'completed') return false;
      if (statusFilter === 'cancelled' && b.status !== 'cancelled') return false;

      // Date filter
      if (dateFilter === 'today' && b.date !== todayStr) return false;
      if (dateFilter === '7days' && (b.date < pastStr || b.date > todayStr)) return false;

      return true;
    });
  }, [bookings, search, statusFilter, dateFilter]);

  const hasActiveFilter = Boolean(search.trim() || statusFilter !== 'all' || dateFilter !== 'all');

  const visibleBookings = useMemo(() => {
    return filtered.slice(0, visibleCount);
  }, [filtered, visibleCount]);

  const hasMoreBookings = visibleCount < filtered.length;

  const handleLoadMoreBookings = () => {
    setVisibleCount((prev) => prev + PAGE_INCREMENT);
  };

  const [checkingInId, setCheckingInId] = useState<string | null>(null);
  const handleCheckIn = useCallback((b: Booking) => {
    setCheckingInId(b.bookingId);
    DataService.checkInBooking(b.bookingId)
      .then(() => setBookings((prev) => prev.map((x) => (x.bookingId === b.bookingId ? { ...x, checkedInAt: new Date().toISOString() } : x))))
      .catch((e) => Alert.alert('Check-in failed', checkInErrorMessage(e)))
      .finally(() => setCheckingInId(null));
  }, []);

  const renderBookingItem = useCallback(
    ({ item }: { item: Booking }) => (
      <BookingCardItem
        booking={item}
        onPress={() => setSelectedBooking(item)}
        onCheckIn={canCheckIn(item) ? () => handleCheckIn(item) : undefined}
        checkingIn={checkingInId === item.bookingId}
      />
    ),
    [handleCheckIn, checkingInId]
  );

  const keyExtractor = useCallback(
    (b: Booking, idx: number) => b.bookingId ?? (b as any)._id ?? b.bookingRef ?? `booking-${idx}`,
    []
  );

  const renderHeader = () => (
    <View style={styles.controlsHeader}>
      {/* Search bar */}
      <View style={styles.searchWrap}>
        <View style={styles.searchBar}>
          <Icon name="search" size={17} color={Colors.textTertiary} />
          <TextInput accessibilityLabel="Search bookings"
            style={styles.searchInput}
            placeholder="Search by ID, customer, pitch..."
            placeholderTextColor={Colors.textTertiary}
            value={search}
            onChangeText={(text) => {
              setSearch(text);
              setVisibleCount(15);
            }}
          />
          {search.length > 0 && (
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Clear search"
              onPress={() => {
                setSearch('');
                setVisibleCount(15);
              }}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Icon name="close-circle" size={16} color={Colors.textTertiary} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Unified 3-Stage Status Filter Strip */}
      <View style={styles.filterStripWrap}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterStrip}
          data={[
            { key: 'all' as const, label: 'All', count: counts.all },
            { key: 'booked' as const, label: 'Booked', count: counts.booked },
            { key: 'completed' as const, label: 'Completed', count: counts.completed },
            { key: 'cancelled' as const, label: 'Cancelled', count: counts.cancelled },
          ]}
          keyExtractor={(item) => item.key}
          renderItem={({ item: tab }) => {
            const isActive = statusFilter === tab.key;
            return (
              <TouchableOpacity
                style={[styles.filterChip, isActive && styles.filterChipActive]}
                onPress={() => {
                  setStatusFilter(tab.key);
                  setVisibleCount(15);
                }}
                activeOpacity={0.7}
              >
                <Text style={[styles.filterChipText, isActive && styles.filterChipTextActive]}>
                  {tab.label}
                </Text>
                <View style={[styles.filterCountBadge, isActive && styles.filterCountBadgeActive]}>
                  <Text style={[styles.filterCountText, isActive && styles.filterCountTextActive]}>
                    {tab.count}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      {/* Date Filter & Quick Reset Bar */}
      <View style={styles.dateBarWrap}>
        <View style={styles.dateSegmentGroup}>
          <TouchableOpacity
            style={[styles.dateSegmentItem, dateFilter === 'all' && styles.dateSegmentItemActive]}
            onPress={() => {
              setDateFilter('all');
              setVisibleCount(15);
            }}
            activeOpacity={0.7}
          >
            <Text style={[styles.dateSegmentText, dateFilter === 'all' && styles.dateSegmentTextActive]}>
              All Time
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.dateSegmentItem, dateFilter === 'today' && styles.dateSegmentItemActive]}
            onPress={() => {
              setDateFilter('today');
              setVisibleCount(15);
            }}
            activeOpacity={0.7}
          >
            <Text style={[styles.dateSegmentText, dateFilter === 'today' && styles.dateSegmentTextActive]}>
              Today
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.dateSegmentItem, dateFilter === '7days' && styles.dateSegmentItemActive]}
            onPress={() => {
              setDateFilter('7days');
              setVisibleCount(15);
            }}
            activeOpacity={0.7}
          >
            <Text style={[styles.dateSegmentText, dateFilter === '7days' && styles.dateSegmentTextActive]}>
              Last 7d
            </Text>
          </TouchableOpacity>
        </View>

        {hasActiveFilter && (
          <TouchableOpacity
            style={styles.clearFiltersBtn}
            onPress={() => {
              setSearch('');
              setStatusFilter('all');
              setDateFilter('all');
              setVisibleCount(15);
            }}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Icon name="close" size={13} color={Colors.primary} />
            <Text style={styles.clearFiltersText}>Reset</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Results Header Hint */}
      <View style={styles.resultsSummaryRow}>
        <Text style={styles.resultsCountText}>
          {filtered.length} {filtered.length === 1 ? 'record' : 'records'} found
        </Text>
        <Text style={styles.tapTipText}>Tap row for full details &amp; actions</Text>
      </View>
    </View>
  );

  const renderEmpty = () => {
    if (loading) {
      return <LoadingSpinner message="Loading bookings..." style={{ paddingVertical: Spacing[10] }} />;
    }
    if (loadError) return <ErrorState message={loadError} onRetry={fetchBookings} />;
    return (
      <View style={styles.emptyWrap}>
        <Icon name="calendar-outline" size={44} color={Colors.textTertiary} />
        <Text style={styles.emptyTitle}>No bookings found</Text>
        <Text style={styles.emptySubtitle}>Try adjusting your search query or filter options.</Text>
      </View>
    );
  };

  const renderFooter = () => {
    if (loading || filtered.length === 0) return null;
    return (
      <LoadMoreButton
        hasMore={hasMoreBookings}
        onLoadMore={handleLoadMoreBookings}
      />
    );
  };

  return (
    <View style={styles.screen}>
      {/* Top App Header */}
      <View style={{ paddingTop: insets.top, backgroundColor: Colors.card }}>
        <View style={styles.headerWrap}>
          <View style={styles.headerTop}>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Go back" onPress={() => navigation.goBack()} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Icon name="arrow-back" size={24} color={Colors.textPrimary} />
            </TouchableOpacity>
            <View style={styles.headerTitles}>
              <Text style={styles.archiveLabel}>ARENA MANAGEMENT</Text>
              <Text style={styles.pageTitle}>Bookings &amp; History</Text>
            </View>
            <View style={styles.headerActions}>
              <TouchableOpacity
                onPress={() => setShowManualModal(true)}
                style={styles.headerAddBtn}
                activeOpacity={0.8}
              >
                <Icon name="add" size={15} color="#fff" />
                <Text style={styles.headerAddBtnText}>New</Text>
              </TouchableOpacity>
              <TouchableOpacity accessibilityRole="button" accessibilityLabel="Refresh bookings" onPress={fetchBookings} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Icon name="refresh" size={20} color={Colors.primary} />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>

      {/* Virtualized High-Performance FlatList */}
      <FlatList
        data={loading ? [] : visibleBookings}
        renderItem={renderBookingItem}
        keyExtractor={keyExtractor}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmpty}
        ListFooterComponent={renderFooter}
        initialNumToRender={10}
        maxToRenderPerBatch={10}
        windowSize={5}
        removeClippedSubviews={Platform.OS === 'android'}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + Spacing[8] }}
      />

      {/* Upgraded Detail & Operational Sheet Modal */}
      <BookingDetailModal
        booking={selectedBooking}
        visible={!!selectedBooking}
        onClose={() => setSelectedBooking(null)}
        onStatusUpdated={(updated) => {
          setBookings((prev) =>
            prev.map((b) =>
              b.bookingId === updated.bookingId ? { ...b, ...updated } : b
            )
          );
          setSelectedBooking((prev) => (prev ? { ...prev, ...updated } : null));
        }}
      />

      {/* Manual Booking Modal */}
      <ManualBookingModal
        visible={showManualModal}
        onClose={() => setShowManualModal(false)}
        onSuccess={() => {
          fetchBookings();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  headerWrap: {
    paddingHorizontal: Spacing[5],
    paddingBottom: Spacing[2.5],
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  headerTop: { flexDirection: 'row', alignItems: 'center', paddingTop: Spacing[2], justifyContent: 'space-between' },
  headerTitles: { flex: 1, alignItems: 'center' },
  archiveLabel: { fontFamily: Typography.Fonts.bodyBold, fontSize: 10, color: Colors.primary, letterSpacing: 1.4 },
  pageTitle: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.lg, color: Colors.textPrimary, letterSpacing: -0.3 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2] },
  headerAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing[2.5],
    paddingVertical: 5,
    borderRadius: BorderRadius.lg,
  },
  headerAddBtnText: {
    fontFamily: Typography.Fonts.bodySemiBold,
    fontSize: Typography.fontSize.xs,
    color: '#fff',
  },

  controlsHeader: { paddingTop: Spacing[2], paddingBottom: Spacing[1] },

  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing[5],
    marginBottom: Spacing[2.5],
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    paddingHorizontal: 14,
    minHeight: 44,
    gap: Spacing[2],
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  searchInput: {
    flex: 1,
    fontFamily: Typography.Fonts.bodyMedium,
    fontSize: Typography.fontSize.sm,
    color: Colors.textPrimary,
  },

  filterStripWrap: { marginBottom: Spacing[2.5] },
  filterStrip: { paddingHorizontal: Spacing[5], gap: Spacing[2] },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: Spacing[3],
    paddingRight: Spacing[2],
    paddingVertical: 5.5,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  filterChipText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.xs, color: Colors.textSecondary },
  filterChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  filterChipTextActive: { color: '#FFFFFF', fontFamily: Typography.Fonts.bodyBold },

  filterCountBadge: {
    paddingHorizontal: 6.5,
    paddingVertical: 1,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.pageBg,
  },
  filterCountBadgeActive: { backgroundColor: 'rgba(255, 255, 255, 0.25)' },
  filterCountText: { fontFamily: Typography.Fonts.bodyBold, fontSize: 11, color: Colors.textTertiary },
  filterCountTextActive: { color: '#FFFFFF' },

  // Date Filter & Reset Bar
  dateBarWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing[5],
    marginBottom: Spacing[2],
  },
  dateSegmentGroup: {
    flexDirection: 'row',
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.full,
    padding: 2.5,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  dateSegmentItem: { paddingHorizontal: Spacing[3], paddingVertical: 4, borderRadius: BorderRadius.full },
  dateSegmentItemActive: { backgroundColor: Colors.primary },
  dateSegmentText: { fontFamily: Typography.Fonts.bodyMedium, fontSize: 11, color: Colors.textTertiary },
  dateSegmentTextActive: { color: '#FFFFFF', fontFamily: Typography.Fonts.bodyBold },

  clearFiltersBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: Spacing[2.5],
    paddingVertical: 4,
    backgroundColor: Colors.primaryLight,
    borderRadius: BorderRadius.full,
  },
  clearFiltersText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: 11, color: Colors.primary },

  resultsSummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing[5],
    paddingVertical: Spacing[1],
  },
  resultsCountText: {
    fontFamily: Typography.Fonts.bodySemiBold,
    fontSize: 11,
    color: Colors.textTertiary,
  },
  tapTipText: {
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: 10,
    color: Colors.textTertiary,
  },

  emptyWrap: { alignItems: 'center', paddingTop: Spacing[12], paddingHorizontal: Spacing[8], gap: Spacing[2] },
  emptyTitle: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  emptySubtitle: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, textAlign: 'center' },

  // Compact High-Density List Card
  cardItem: {
    marginHorizontal: Spacing[5],
    marginBottom: Spacing[2.5],
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    paddingHorizontal: 14,
    paddingVertical: Spacing[3],
    borderWidth: 1,
    borderColor: Colors.borderLight,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1.5,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing[2],
  },
  slotGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  slotTimeText: {
    fontFamily: Typography.Fonts.bodyBold,
    fontSize: Typography.fontSize.xs,
    color: Colors.primary,
  },

  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  statusBadge: {
    paddingHorizontal: Spacing[2],
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  statusBadgeText: { fontFamily: Typography.Fonts.bodyBold, fontSize: 9.5, letterSpacing: 0.4 },
  payIndicator: {
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
  },
  payIndicatorPaid: { backgroundColor: '#ECFDF5' },
  payIndicatorUnpaid: { backgroundColor: '#FFFBEB' },
  payIndicatorText: { fontSize: 9.5, fontFamily: Typography.Fonts.bodyBold },
  payIndicatorTextPaid: { color: '#059669' },
  payIndicatorTextUnpaid: { color: '#D97706' },

  cardBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing[1],
  },
  customerInfoGroup: { flex: 1, paddingRight: Spacing[2] },
  playerNameText: {
    fontFamily: Typography.Fonts.bodyBold,
    fontSize: Typography.fontSize.sm,
    color: Colors.textPrimary,
  },
  subMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 1,
  },
  pitchNameMeta: {
    fontFamily: Typography.Fonts.bodySemiBold,
    fontSize: 11,
    color: Colors.textSecondary,
    maxWidth: 120,
  },
  bookingCodeText: {
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: 11,
    color: Colors.textTertiary,
  },
  dotSep: { color: Colors.textTertiary, fontSize: 8 },
  checkInBtn: { marginTop: Spacing[3], minHeight: 44, borderRadius: BorderRadius.lg, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.primary },
  checkInText: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.base, color: Colors.white },
  checkedInRow: { marginTop: Spacing[3], flexDirection: 'row', alignItems: 'center', gap: Spacing[1] },
  checkedInText: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.success },
  dateMetaText: {
    fontFamily: Typography.Fonts.bodyMedium,
    fontSize: 11,
    color: Colors.textSecondary,
  },

  cardRightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  amountText: {
    fontFamily: Typography.Fonts.displayBold,
    fontSize: Typography.fontSize.sm,
    color: Colors.textPrimary,
  },
});
