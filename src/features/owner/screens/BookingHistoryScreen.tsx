import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Alert,
  Modal,
  KeyboardAvoidingView,
  Platform,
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
import type { Booking } from '../../../types/models';
import { ManualBookingModal } from '../components/ManualBookingModal';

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
  return `${String(h > 12 ? h - 12 : h).padStart(2, '0')}:00 ${h >= 12 ? 'PM' : 'AM'}`;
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

export default function BookingHistoryScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const scrollRef = React.useRef<ScrollView>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [dateFilter, setDateFilter] = useState<DateFilter>('all');
  const [visibleCount, setVisibleCount] = useState(10);
  const PAGE_INCREMENT = 10;
  const [receiptLoadingId, setReceiptLoadingId] = useState<string | null>(null);

  // Detail & Action Modal state
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [showManualModal, setShowManualModal] = useState(false);

  // Notify Player Modal state
  const [showNotifyModal, setShowNotifyModal] = useState(false);
  const [notifyMessage, setNotifyMessage] = useState('');
  const [notifySending, setNotifySending] = useState(false);

  const fetchBookings = () => {
    setLoading(true);
    DataService.getOwnerBookings()
      .then(setBookings)
      .catch(() => {})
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
    const todayStr = new Date().toISOString().split('T')[0];

    const pastDate = new Date();
    pastDate.setDate(pastDate.getDate() - 7);
    const pastStr = pastDate.toISOString().split('T')[0];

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

  const viewReceipt = (booking: Booking) => {
    setReceiptLoadingId(booking.bookingId);
    DataService.getBookingReceipt(booking.bookingId)
      .then((b: Booking) =>
        Alert.alert(
          `Receipt · ${b.bookingRef ?? b.bookingId}`,
          `${b.venueName || 'Turf'} (${b.pitchName})\n${fmtDate(b.date)}, ${fmtTime(b.startTime)} – ${fmtTime(b.endTime)}\n\nPlayer: ${b.teamName || (b as any).playerName || 'Player'}\nAmount: ৳${b.totalAmount.toLocaleString()}\nPayment: ${(b.paymentMethod || 'cash').toUpperCase()} (${(b.paymentStatus || 'paid').toUpperCase()})`
        )
      )
      .catch(() => Alert.alert('Could not load receipt', 'Please try again.'))
      .finally(() => setReceiptLoadingId(null));
  };

  const handleUpdateStatus = async (
    targetBooking: Booking,
    newStatus: 'confirmed' | 'completed' | 'cancelled',
    newPaymentStatus?: 'paid'
  ) => {
    setActionLoading(true);
    try {
      await DataService.updateBookingStatus(targetBooking.bookingId, {
        status: newStatus,
        paymentStatus: newPaymentStatus,
      });
      setBookings((prev) =>
        prev.map((b) =>
          b.bookingId === targetBooking.bookingId
            ? { ...b, status: newStatus, paymentStatus: newPaymentStatus ?? b.paymentStatus }
            : b
        )
      );
      if (selectedBooking?.bookingId === targetBooking.bookingId) {
        setSelectedBooking((prev) =>
          prev ? { ...prev, status: newStatus, paymentStatus: newPaymentStatus ?? prev.paymentStatus } : null
        );
      }
      Alert.alert(
        'Booking Updated',
        newStatus === 'completed'
          ? 'Booking marked as Paid & Completed. Revenue has been recorded.'
          : newStatus === 'cancelled'
          ? 'Booking has been cancelled and slot released.'
          : 'Booking has been confirmed.'
      );
    } catch {
      Alert.alert('Update Failed', 'Could not update booking status. Please try again.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDirectComplete = (booking: Booking) => {
    Alert.alert(
      'Mark Paid & Completed',
      `Mark booking #${booking.bookingRef ?? booking.bookingId} as Paid & Completed? This will add ৳${booking.totalAmount.toLocaleString()} to your revenue.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: () => handleUpdateStatus(booking, 'completed', 'paid'),
        },
      ]
    );
  };

  const handleDirectCancel = (booking: Booking) => {
    Alert.alert(
      'Cancel Booking',
      `Are you sure you want to cancel booking #${booking.bookingRef ?? booking.bookingId} and release the slot?`,
      [
        { text: 'Keep Booking', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: () => handleUpdateStatus(booking, 'cancelled'),
        },
      ]
    );
  };

  const handleSendNotification = async () => {
    if (!selectedBooking || !notifyMessage.trim()) return;
    setNotifySending(true);
    try {
      await DataService.notifyPlayer(selectedBooking.bookingId, {
        title: 'Update regarding your booking',
        message: notifyMessage.trim(),
      });
      setShowNotifyModal(false);
      setNotifyMessage('');
      Alert.alert('Notification Sent', 'Player has been notified.');
    } catch {
      Alert.alert('Error', 'Could not send notification. Please try again.');
    } finally {
      setNotifySending(false);
    }
  };

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <View style={styles.headerWrap}>
          <View style={styles.headerTop}>
            <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Icon name="arrow-back" size={24} color={Colors.textPrimary} />
            </TouchableOpacity>
            <View style={styles.headerTitles}>
              <Text style={styles.archiveLabel}>BOOKING MANAGEMENT</Text>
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
              <TouchableOpacity onPress={fetchBookings} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Icon name="refresh" size={20} color={Colors.primary} />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>

      <ScrollView ref={scrollRef} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + Spacing[8] }}>
        {/* Search bar */}
        <View style={styles.searchWrap}>
          <View style={styles.searchBar}>
            <Icon name="search" size={18} color={Colors.textTertiary} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by ID or player name…"
              placeholderTextColor={Colors.textTertiary}
              value={search}
              onChangeText={(text) => {
                setSearch(text);
                setVisibleCount(10);
              }}
            />
            {search.length > 0 && (
              <TouchableOpacity
                onPress={() => {
                  setSearch('');
                  setVisibleCount(10);
                }}
              >
                <Icon name="close-circle" size={16} color={Colors.textTertiary} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Unified 3-Stage Status Filter Strip */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterStrip}>
          {([
            { key: 'all' as const, label: 'All', count: counts.all },
            { key: 'booked' as const, label: 'Booked', count: counts.booked },
            { key: 'completed' as const, label: 'Completed', count: counts.completed },
            { key: 'cancelled' as const, label: 'Cancelled', count: counts.cancelled },
          ]).map((tab) => {
            const isActive = statusFilter === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                style={[styles.filterChip, isActive && styles.filterChipActive]}
                onPress={() => {
                  setStatusFilter(tab.key);
                  setVisibleCount(10);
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
          })}
        </ScrollView>

        {/* Date Filter & Quick Reset Bar */}
        <View style={styles.dateBarWrap}>
          <View style={styles.dateSegmentGroup}>
            <TouchableOpacity
              style={[styles.dateSegmentItem, dateFilter === 'all' && styles.dateSegmentItemActive]}
              onPress={() => {
                setDateFilter('all');
                setVisibleCount(10);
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
                setVisibleCount(10);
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
                setVisibleCount(10);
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
                setVisibleCount(10);
              }}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Icon name="close" size={13} color={Colors.primary} />
              <Text style={styles.clearFiltersText}>Reset</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Booking Card List (1:1 Web Parity) */}
        {loading ? (
          <LoadingSpinner message="Loading bookings..." style={{ paddingVertical: Spacing[10] }} />
        ) : filtered.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Icon name="calendar-outline" size={44} color={Colors.textTertiary} />
            <Text style={styles.emptyTitle}>No bookings found</Text>
            <Text style={styles.emptySubtitle}>Try adjusting your search query or filter options.</Text>
          </View>
        ) : (
          visibleBookings.map((b, idx) => {
            const isBooked = isBookedStage(b.status);
            const isCompleted = b.status === 'completed';
            const isCancelled = b.status === 'cancelled';
            const isMaintenance = b.category === 'maintenance';
            const cfg = STATUS_CFG[b.status] ?? STATUS_CFG.booked;
            const isPaid = b.paymentStatus === 'paid';
            const itemKey = b.bookingId ?? (b as any)._id ?? b.bookingRef ?? `booking-${idx}`;
            const playerDisplayName = getPlayerName(b);
            const initials = playerDisplayName
              .split(' ')
              .map((w) => w[0])
              .filter(Boolean)
              .slice(0, 2)
              .join('')
              .toUpperCase() || 'P';
            const bookingCode = b.code || b.bookingRef || b.bookingId;

            return (
              <TouchableOpacity
                key={itemKey}
                style={styles.bookingCard}
                activeOpacity={0.88}
                onPress={() => setSelectedBooking(b)}
              >
                {/* Card Top: Player / Team + Status Badges (1:1 Web Parity) */}
                <View style={styles.cardTop}>
                  <View style={styles.playerAvatar}>
                    <Text style={styles.avatarInitial}>{initials}</Text>
                  </View>
                  <View style={styles.playerMeta}>
                    <Text style={styles.playerName} numberOfLines={1}>
                      {playerDisplayName}
                    </Text>
                    <Text style={styles.bookingCode}>#{bookingCode}</Text>
                  </View>
                  <View style={styles.badgeCol}>
                    {isMaintenance ? (
                      <View style={[styles.statusBadge, { backgroundColor: '#FEF3C7', borderColor: '#FDE68A' }]}>
                        <Text style={[styles.statusBadgeText, { color: '#92400E' }]}>MAINTENANCE</Text>
                      </View>
                    ) : (
                      <>
                        <View style={[styles.statusBadge, { backgroundColor: cfg.bg, borderColor: cfg.border }]}>
                          <Text style={[styles.statusBadgeText, { color: cfg.text }]}>{cfg.label}</Text>
                        </View>
                        <View style={[styles.payPill, isPaid ? styles.payPillPaid : styles.payPillUnpaid]}>
                          <Text style={[styles.payText, isPaid ? styles.payTextPaid : styles.payTextUnpaid]}>
                            {isPaid ? '● Paid' : '○ Unpaid'}
                          </Text>
                        </View>
                      </>
                    )}
                  </View>
                </View>

                <View style={styles.divider} />

                {/* Ground & Pitch Details (Web Row Parity) */}
                <View style={styles.detailsBlock}>
                  <View style={styles.detailItemRow}>
                    <Icon name="business-outline" size={14} color={Colors.primary} />
                    <Text style={styles.groundNameText} numberOfLines={1}>
                      {b.venueName || 'Turf Arena'}
                      <Text style={styles.pitchNameText}> · {b.pitchName || 'Court A'}</Text>
                    </Text>
                  </View>

                  <View style={styles.detailItemRow}>
                    <Icon name="calendar-outline" size={14} color={Colors.textTertiary} />
                    <Text style={styles.dateText}>{fmtDate(b.date)}</Text>
                    <Text style={styles.bulletSep}>•</Text>
                    <Icon name="time-outline" size={14} color={Colors.primary} />
                    <Text style={styles.timeSlotText}>
                      {fmtTime(b.startTime)} – {fmtTime(b.endTime)}
                    </Text>
                  </View>
                </View>

                {/* Amount Row (Web 1:1) */}
                <View style={styles.amountRow}>
                  <Text style={styles.amountLabel}>Total Amount</Text>
                  <Text style={styles.amountValue}>
                    {isMaintenance ? '৳0 (N/A)' : `৳${b.totalAmount.toLocaleString()}`}
                  </Text>
                </View>

                {/* Cancel Reason */}
                {isCancelled && b.cancelReason ? (
                  <View style={styles.cancelReasonBox}>
                    <Icon name="alert-circle" size={14} color="#DC2626" />
                    <Text style={styles.cancelReasonText}>{b.cancelReason}</Text>
                  </View>
                ) : null}

                {/* Action Buttons Row matching Web 1:1 */}
                <View style={styles.cardActionRow}>
                  {isBooked ? (
                    <View style={styles.actionButtonsGroup}>
                      <TouchableOpacity
                        style={styles.paidCompleteBtn}
                        activeOpacity={0.8}
                        onPress={() => handleDirectComplete(b)}
                        disabled={actionLoading}
                      >
                        <Icon name="checkmark-circle" size={14} color="#059669" />
                        <Text style={styles.paidCompleteText}>Paid &amp; Completed</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.cancelBtn}
                        activeOpacity={0.8}
                        onPress={() => handleDirectCancel(b)}
                        disabled={actionLoading}
                      >
                        <Icon name="close-circle-outline" size={14} color="#DC2626" />
                        <Text style={styles.cancelBtnText}>Cancel</Text>
                      </TouchableOpacity>
                    </View>
                  ) : isCompleted ? (
                    <View style={styles.completedActionGroup}>
                      <TouchableOpacity
                        style={styles.receiptBtn}
                        activeOpacity={0.8}
                        onPress={() => viewReceipt(b)}
                        disabled={receiptLoadingId === b.bookingId}
                      >
                        <Icon name="receipt-outline" size={13} color={Colors.textPrimary} />
                        <Text style={styles.receiptBtnText}>
                          {receiptLoadingId === b.bookingId ? 'Loading...' : 'Receipt'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <Text style={styles.cancelledNote}>Booking Cancelled</Text>
                  )}
                </View>
              </TouchableOpacity>
            );
          })
        )}

        {!loading && (
          <LoadMoreButton
            hasMore={hasMoreBookings}
            onLoadMore={handleLoadMoreBookings}
          />
        )}
      </ScrollView>

      {/* Booking Detail & Action Sheet Modal */}
      <Modal
        visible={!!selectedBooking}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedBooking(null)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setSelectedBooking(null)}
          />
          <View style={[styles.modalSheet, { paddingBottom: insets.bottom + Spacing[4] }]}>
            <View style={styles.grabber} />

            {selectedBooking && (
              <>
                <View style={styles.modalHeader}>
                  <View>
                    <Text style={styles.modalTitle}>
                      {getPlayerName(selectedBooking)}
                    </Text>
                    <Text style={styles.modalSubId}>
                      #{selectedBooking.code ?? selectedBooking.bookingRef ?? selectedBooking.bookingId}
                    </Text>
                  </View>
                  <TouchableOpacity onPress={() => setSelectedBooking(null)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                    <Icon name="close" size={22} color={Colors.textPrimary} />
                  </TouchableOpacity>
                </View>

                {/* Details list */}
                <View style={styles.modalDetailBox}>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Player / Team</Text>
                    <Text style={styles.detailVal}>
                      {selectedBooking.teamName && selectedBooking.teamName !== 'Walk-in'
                        ? `${getPlayerName(selectedBooking)} (${selectedBooking.teamName})`
                        : getPlayerName(selectedBooking)}
                    </Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Ground / Venue</Text>
                    <Text style={styles.detailVal}>{selectedBooking.venueName || 'Turf Arena'}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Pitch / Court</Text>
                    <Text style={styles.detailVal}>{selectedBooking.pitchName}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Date &amp; Time</Text>
                    <Text style={styles.detailVal}>
                      {fmtDate(selectedBooking.date)}, {fmtTime(selectedBooking.startTime)} – {fmtTime(selectedBooking.endTime)}
                    </Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Total Amount</Text>
                    <Text style={[styles.detailVal, { color: Colors.primary, fontFamily: Typography.Fonts.displayBold }]}>
                      ৳{selectedBooking.totalAmount.toLocaleString()}
                    </Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Payment Method</Text>
                    <Text style={styles.detailVal}>
                      {(selectedBooking.paymentMethod || 'cash').toUpperCase()} ({(selectedBooking.paymentStatus || 'paid').toUpperCase()})
                    </Text>
                  </View>
                  {selectedBooking.phone ? (
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Player Phone</Text>
                      <Text style={styles.detailVal}>{selectedBooking.phone}</Text>
                    </View>
                  ) : null}
                </View>

                {/* Status Transitions */}
                <Text style={styles.sectionHeading}>Actions</Text>
                <View style={styles.modalActionButtons}>
                  {isBookedStage(selectedBooking.status) && (
                    <>
                      <TouchableOpacity
                        style={[styles.primaryActionBtn, actionLoading && styles.btnDisabled]}
                        onPress={() => handleUpdateStatus(selectedBooking, 'completed', 'paid')}
                        disabled={actionLoading}
                      >
                        <Icon name="checkmark-circle" size={18} color="#fff" />
                        <Text style={styles.primaryActionBtnText}>Mark Paid &amp; Completed</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[styles.cancelBookingBtn, actionLoading && styles.btnDisabled]}
                        onPress={() => handleDirectCancel(selectedBooking)}
                        disabled={actionLoading}
                      >
                        <Icon name="close-circle-outline" size={18} color="#DC2626" />
                        <Text style={styles.cancelBookingBtnText}>Cancel Booking</Text>
                      </TouchableOpacity>
                    </>
                  )}

                  <View style={{ flexDirection: 'row', gap: Spacing[2], marginTop: Spacing[1] }}>
                    <TouchableOpacity
                      style={styles.secondaryActionBtn}
                      onPress={() => {
                        setShowNotifyModal(true);
                      }}
                    >
                      <Icon name="notifications-outline" size={16} color={Colors.primary} />
                      <Text style={styles.secondaryActionBtnText}>Notify Player</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.secondaryActionBtn}
                      onPress={() => viewReceipt(selectedBooking)}
                    >
                      <Icon name="receipt-outline" size={16} color={Colors.primary} />
                      <Text style={styles.secondaryActionBtnText}>View Receipt</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </>
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Notify Player Modal */}
      <Modal
        visible={showNotifyModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowNotifyModal(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setShowNotifyModal(false)}
          />
          <View style={[styles.modalSheet, { paddingBottom: insets.bottom + Spacing[4] }]}>
            <View style={styles.grabber} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Notify Player</Text>
              <TouchableOpacity onPress={() => setShowNotifyModal(false)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Icon name="close" size={22} color={Colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalSubtitle}>
              Send an update or reminder to {selectedBooking?.teamName || (selectedBooking as any)?.playerName || 'the player'}.
            </Text>

            <View style={styles.notifyInputBox}>
              <TextInput
                style={styles.notifyInput}
                multiline
                numberOfLines={3}
                value={notifyMessage}
                onChangeText={setNotifyMessage}
                placeholder="e.g. Please arrive 15 minutes before your slot time..."
                placeholderTextColor={Colors.textTertiary}
              />
            </View>

            <TouchableOpacity
              style={[styles.primaryActionBtn, (!notifyMessage.trim() || notifySending) && styles.btnDisabled]}
              onPress={handleSendNotification}
              disabled={!notifyMessage.trim() || notifySending}
            >
              <Icon name="send" size={16} color="#fff" />
              <Text style={styles.primaryActionBtnText}>
                {notifySending ? 'Sending...' : 'Send Message'}
              </Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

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

  headerWrap: { paddingHorizontal: Spacing[5], paddingBottom: Spacing[2] },
  headerTop: { flexDirection: 'row', alignItems: 'center', paddingTop: Spacing[2], justifyContent: 'space-between' },
  headerTitles: { flex: 1, alignItems: 'center' },
  archiveLabel: { fontFamily: Typography.Fonts.bodyBold, fontSize: 10, color: Colors.primary, letterSpacing: 1.4 },
  pageTitle: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.xl, color: Colors.textPrimary, letterSpacing: -0.3 },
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

  searchWrap: { flexDirection: 'row', alignItems: 'center', gap: Spacing[3], paddingHorizontal: Spacing[5], marginTop: Spacing[2], marginBottom: Spacing[3] },
  searchBar: { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.card, borderRadius: BorderRadius.xl, paddingHorizontal: Spacing[4], height: 46, gap: Spacing[2], borderWidth: 1, borderColor: Colors.borderLight },
  searchInput: { flex: 1, fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.sm, color: Colors.textPrimary },

  filterStrip: { paddingHorizontal: Spacing[5], gap: Spacing[2], marginBottom: Spacing[3] },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: Spacing[3],
    paddingRight: Spacing[2],
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  filterChipText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.xs, color: Colors.textSecondary },

  filterChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterChipTextActive: {
    color: '#FFFFFF',
    fontFamily: Typography.Fonts.bodyBold,
  },

  filterCountBadge: {
    paddingHorizontal: 7,
    paddingVertical: 1.5,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.pageBg,
  },
  filterCountBadgeActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  filterCountText: {
    fontFamily: Typography.Fonts.bodyBold,
    fontSize: 11,
    color: Colors.textTertiary,
  },
  filterCountTextActive: {
    color: '#FFFFFF',
  },

  // Date Filter & Reset Bar
  dateBarWrap: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing[5], marginBottom: Spacing[3] },
  dateSegmentGroup: { flexDirection: 'row', backgroundColor: Colors.card, borderRadius: BorderRadius.full, padding: 3, borderWidth: 1, borderColor: Colors.borderLight },
  dateSegmentItem: { paddingHorizontal: Spacing[3], paddingVertical: 4, borderRadius: BorderRadius.full },
  dateSegmentItemActive: { backgroundColor: Colors.primary },
  dateSegmentText: { fontFamily: Typography.Fonts.bodyMedium, fontSize: 11, color: Colors.textTertiary },
  dateSegmentTextActive: { color: '#FFFFFF', fontFamily: Typography.Fonts.bodyBold },

  clearFiltersBtn: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: Spacing[2.5], paddingVertical: 4, backgroundColor: Colors.primaryLight, borderRadius: BorderRadius.full },
  clearFiltersText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: 11, color: Colors.primary },

  emptyWrap: { alignItems: 'center', paddingTop: Spacing[12], paddingHorizontal: Spacing[8], gap: Spacing[2] },
  emptyTitle: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  emptySubtitle: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, textAlign: 'center' },

  // Booking Card (Web Parity)
  bookingCard: {
    marginHorizontal: Spacing[5],
    marginBottom: Spacing[3],
    backgroundColor: Colors.card,
    borderRadius: BorderRadius['2xl'],
    padding: Spacing[4],
    borderWidth: 1,
    borderColor: Colors.borderLight,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: Spacing[3] },
  playerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontFamily: Typography.Fonts.displayBold,
    fontSize: Typography.fontSize.base,
    color: Colors.primary,
  },
  playerMeta: { flex: 1 },
  playerName: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  bookingCode: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.textTertiary, marginTop: 1 },

  badgeCol: { alignItems: 'flex-end', gap: 4 },
  statusBadge: {
    paddingHorizontal: Spacing[2.5],
    paddingVertical: 3,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  statusBadgeText: { fontFamily: Typography.Fonts.bodyBold, fontSize: 10, letterSpacing: 0.5 },
  payPill: {
    paddingHorizontal: Spacing[2],
    paddingVertical: 1,
    borderRadius: BorderRadius.full,
  },
  payPillPaid: { backgroundColor: '#ECFDF5' },
  payPillUnpaid: { backgroundColor: '#FFFBEB' },
  payText: { fontSize: 10, fontFamily: Typography.Fonts.bodyBold },
  payTextPaid: { color: '#059669' },
  payTextUnpaid: { color: '#D97706' },

  divider: { height: 1, backgroundColor: Colors.borderLight, marginVertical: Spacing[3] },

  detailsBlock: { gap: Spacing[1.5], marginBottom: Spacing[3] },
  detailItemRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  groundNameText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.xs, color: Colors.textPrimary, flex: 1 },
  pitchNameText: { fontFamily: Typography.Fonts.bodyRegular, color: Colors.textSecondary },
  dateText: { fontFamily: Typography.Fonts.bodyMedium, fontSize: 11, color: Colors.textSecondary },
  bulletSep: { color: Colors.textTertiary, fontSize: 8 },
  timeSlotText: { fontFamily: Typography.Fonts.bodyBold, fontSize: 11, color: Colors.primary },

  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.pageBg,
    borderRadius: BorderRadius.lg,
    paddingHorizontal: Spacing[3],
    paddingVertical: Spacing[2],
    marginBottom: Spacing[3],
  },
  amountLabel: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.xs, color: Colors.textSecondary },
  amountValue: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },

  cancelReasonBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[1.5],
    backgroundColor: '#FEF2F2',
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing[3],
    paddingVertical: Spacing[2],
    marginBottom: Spacing[3],
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  cancelReasonText: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: '#DC2626', flex: 1 },

  // Card Actions (Web Parity)
  cardActionRow: {
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    paddingTop: Spacing[2.5],
  },
  actionButtonsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: Spacing[2],
  },
  paidCompleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#ECFDF5',
    paddingHorizontal: Spacing[3],
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  paidCompleteText: { fontFamily: Typography.Fonts.bodyBold, fontSize: 11, color: '#059669' },
  cancelBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FEF2F2',
    paddingHorizontal: Spacing[3],
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  cancelBtnText: { fontFamily: Typography.Fonts.bodyBold, fontSize: 11, color: '#DC2626' },

  completedActionGroup: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  receiptBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.pageBg,
    paddingHorizontal: Spacing[3],
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  receiptBtnText: { fontFamily: Typography.Fonts.bodyBold, fontSize: 11, color: Colors.textPrimary },
  cancelledNote: { fontFamily: Typography.Fonts.bodyMedium, fontSize: 11, color: Colors.textTertiary, textAlign: 'right' },

  // Modals
  modalOverlay: { flex: 1, justifyContent: 'flex-end' },
  modalBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.45)' },
  modalSheet: { backgroundColor: Colors.card, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: Spacing[5], paddingTop: Spacing[3] },
  grabber: { width: 40, height: 4, borderRadius: 2, backgroundColor: Colors.borderLight, alignSelf: 'center', marginBottom: Spacing[4] },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing[3] },
  modalTitle: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.xl, color: Colors.textPrimary },
  modalSubId: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.textTertiary, marginTop: 1 },
  modalSubtitle: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, marginBottom: Spacing[3] },

  modalDetailBox: { backgroundColor: Colors.pageBg, borderRadius: BorderRadius.xl, padding: Spacing[3], gap: Spacing[2.5], marginBottom: Spacing[4], borderWidth: 1, borderColor: Colors.borderLight },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  detailLabel: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.xs, color: Colors.textTertiary },
  detailVal: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.textPrimary },

  sectionHeading: { fontFamily: Typography.Fonts.bodyBold, fontSize: 11, color: Colors.textTertiary, letterSpacing: 1, textTransform: 'uppercase', marginBottom: Spacing[2] },
  modalActionButtons: { gap: Spacing[2], marginBottom: Spacing[2] },
  primaryActionBtn: { backgroundColor: Colors.primary, height: 48, borderRadius: BorderRadius.xl, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing[2] },
  primaryActionBtnText: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: '#fff' },
  secondaryActionBtn: { flex: 1, backgroundColor: Colors.primaryLight, height: 44, borderRadius: BorderRadius.xl, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing[1.5] },
  secondaryActionBtnText: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.xs, color: Colors.primary },
  cancelBookingBtn: { height: 44, borderRadius: BorderRadius.xl, borderWidth: 1, borderColor: '#FECACA', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing[1.5], backgroundColor: '#FEF2F2' },
  cancelBookingBtnText: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.xs, color: '#DC2626' },
  btnDisabled: { opacity: 0.5 },

  notifyInputBox: { backgroundColor: Colors.pageBg, borderRadius: BorderRadius.xl, borderWidth: 1, borderColor: Colors.borderLight, padding: Spacing[3], minHeight: 90, marginBottom: Spacing[4] },
  notifyInput: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textPrimary, textAlignVertical: 'top' },
});
