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
import { DataService } from '../../../services/data.service';
import type { Booking } from '../../../types/models';

type Props = OwnerScreenProps<'BookingHistory'>;

type StatusFilter = 'all' | 'confirmed' | 'pending_payment' | 'completed' | 'cancelled';
type DateFilter = 'all' | 'today' | '7days';

const STATUS_CFG: Record<string, { bg: string; text: string; label: string }> = {
  completed: { bg: '#E8F5EE', text: '#2D9B5A', label: 'COMPLETED' },
  confirmed: { bg: '#E8F5EE', text: '#2D9B5A', label: 'CONFIRMED' },
  pending_payment: { bg: '#FFF7ED', text: '#DD6B20', label: 'PENDING' },
  cancelled: { bg: '#FFF5F5', text: '#E53E3E', label: 'CANCELLED' },
};

function fmtDate(iso: string) {
  const d = new Date(`${iso}T00:00:00`);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function fmtTime(t: string) {
  const h = parseInt(t.split(':')[0], 10);
  return `${String(h > 12 ? h - 12 : h).padStart(2, '0')}:00 ${h >= 12 ? 'PM' : 'AM'}`;
}

export default function BookingHistoryScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [dateFilter, setDateFilter] = useState<DateFilter>('all');
  const [receiptLoadingId, setReceiptLoadingId] = useState<string | null>(null);

  // Detail & Action Modal state
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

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

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const todayStr = new Date().toISOString().split('T')[0];

    const pastDate = new Date();
    pastDate.setDate(pastDate.getDate() - 7);
    const pastStr = pastDate.toISOString().split('T')[0];

    return bookings.filter((b) => {
      // Query filter
      if (q && !((b.teamName ?? '').toLowerCase().includes(q) || (b.bookingRef ?? '').toLowerCase().includes(q) || (b.pitchName ?? '').toLowerCase().includes(q))) {
        return false;
      }
      // Status filter
      if (statusFilter !== 'all' && b.status !== statusFilter) {
        return false;
      }
      // Date filter
      if (dateFilter === 'today' && b.date !== todayStr) {
        return false;
      }
      if (dateFilter === '7days' && (b.date < pastStr || b.date > todayStr)) {
        return false;
      }
      return true;
    });
  }, [bookings, search, statusFilter, dateFilter]);

  const viewReceipt = (booking: Booking) => {
    setReceiptLoadingId(booking.bookingId);
    DataService.getBookingReceipt(booking.bookingId)
      .then((b: Booking) =>
        Alert.alert(
          `Receipt · ${b.bookingRef ?? b.bookingId}`,
          `${b.pitchName}\n${fmtDate(b.date)}, ${fmtTime(b.startTime)} - ${fmtTime(b.endTime)}\n\nPlayer: ${b.teamName || 'Player'}\nAmount: ৳${b.totalAmount.toLocaleString()}\nPayment: ${b.paymentMethod} (${b.paymentStatus})`
        )
      )
      .catch(() => Alert.alert('Could not load receipt', 'Please try again.'))
      .finally(() => setReceiptLoadingId(null));
  };

  const handleUpdateStatus = async (newStatus: 'confirmed' | 'completed' | 'cancelled', newPaymentStatus?: 'paid') => {
    if (!selectedBooking) return;
    setActionLoading(true);
    try {
      await DataService.updateBookingStatus(selectedBooking.bookingId, {
        status: newStatus,
        paymentStatus: newPaymentStatus,
      });
      setBookings((prev) =>
        prev.map((b) =>
          b.bookingId === selectedBooking.bookingId
            ? { ...b, status: newStatus, paymentStatus: newPaymentStatus ?? b.paymentStatus }
            : b
        )
      );
      setSelectedBooking(null);
      Alert.alert('Booking Updated', `Booking has been marked as ${newStatus}.`);
    } catch {
      Alert.alert('Update Failed', 'Could not update booking status. Please try again.');
    } finally {
      setActionLoading(false);
    }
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
              <Text style={styles.pageTitle}>Bookings & History</Text>
            </View>
            <TouchableOpacity onPress={fetchBookings} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Icon name="refresh" size={20} color={Colors.primary} />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + Spacing[8] }}>
        {/* Search bar */}
        <View style={styles.searchWrap}>
          <View style={styles.searchBar}>
            <Icon name="search" size={18} color={Colors.textTertiary} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by team, ref, or pitch..."
              placeholderTextColor={Colors.textTertiary}
              value={search}
              onChangeText={setSearch}
            />
            {search.length > 0 && (
              <TouchableOpacity onPress={() => setSearch('')}>
                <Icon name="close-circle" size={16} color={Colors.textTertiary} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Status Filter Pills */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterStrip}>
          <TouchableOpacity
            style={[styles.filterChip, statusFilter === 'all' && styles.filterChipActive]}
            onPress={() => setStatusFilter('all')}
          >
            <Text style={[styles.filterChipText, statusFilter === 'all' && styles.filterChipTextActive]}>
              All ({bookings.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterChip, statusFilter === 'confirmed' && styles.filterChipActive]}
            onPress={() => setStatusFilter('confirmed')}
          >
            <Text style={[styles.filterChipText, statusFilter === 'confirmed' && styles.filterChipTextActive]}>
              Confirmed
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterChip, statusFilter === 'pending_payment' && styles.filterChipActive]}
            onPress={() => setStatusFilter('pending_payment')}
          >
            <Text style={[styles.filterChipText, statusFilter === 'pending_payment' && styles.filterChipTextActive]}>
              Pending Payment
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterChip, statusFilter === 'completed' && styles.filterChipActive]}
            onPress={() => setStatusFilter('completed')}
          >
            <Text style={[styles.filterChipText, statusFilter === 'completed' && styles.filterChipTextActive]}>
              Completed
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterChip, statusFilter === 'cancelled' && styles.filterChipActive]}
            onPress={() => setStatusFilter('cancelled')}
          >
            <Text style={[styles.filterChipText, statusFilter === 'cancelled' && styles.filterChipTextActive]}>
              Cancelled
            </Text>
          </TouchableOpacity>
        </ScrollView>

        {/* Date Filter Chips */}
        <View style={styles.dateFilterRow}>
          <TouchableOpacity
            style={[styles.dateChip, dateFilter === 'all' && styles.dateChipActive]}
            onPress={() => setDateFilter('all')}
          >
            <Text style={[styles.dateChipText, dateFilter === 'all' && styles.dateChipTextActive]}>All Time</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.dateChip, dateFilter === 'today' && styles.dateChipActive]}
            onPress={() => setDateFilter('today')}
          >
            <Text style={[styles.dateChipText, dateFilter === 'today' && styles.dateChipTextActive]}>Today Only</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.dateChip, dateFilter === '7days' && styles.dateChipActive]}
            onPress={() => setDateFilter('7days')}
          >
            <Text style={[styles.dateChipText, dateFilter === '7days' && styles.dateChipTextActive]}>Last 7 Days</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <LoadingSpinner message="Loading bookings..." style={{ paddingVertical: Spacing[10] }} />
        ) : filtered.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Icon name="calendar-outline" size={44} color={Colors.textTertiary} />
            <Text style={styles.emptyTitle}>No bookings found</Text>
            <Text style={styles.emptySubtitle}>Try adjusting your search query or filter options.</Text>
          </View>
        ) : (
          filtered.map((b, idx) => {
            const cfg = STATUS_CFG[b.status] ?? STATUS_CFG.completed;
            const isCompleted = b.status === 'completed';
            const itemKey = b.bookingId ?? (b as any)._id ?? b.bookingRef ?? `booking-${idx}`;
            return (
              <TouchableOpacity
                key={itemKey}
                style={styles.bookingCard}
                activeOpacity={0.85}
                onPress={() => setSelectedBooking(b)}
              >
                {/* Top row */}
                <View style={styles.cardTop}>
                  <View style={styles.playerIcon}>
                    <Icon name="person" size={20} color={Colors.primary} />
                  </View>
                  <View style={styles.playerInfo}>
                    <Text style={styles.playerName}>{b.teamName ?? 'Player Booking'}</Text>
                    <Text style={styles.bookingId}>#{b.bookingRef ?? b.bookingId}</Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: cfg.bg }]}>
                    <Text style={[styles.statusBadgeText, { color: cfg.text }]}>{cfg.label}</Text>
                  </View>
                </View>

                <View style={styles.divider} />

                {/* Info grid */}
                <View style={styles.infoGrid}>
                  <View style={styles.infoCell}>
                    <Text style={styles.infoLabel}>DATE</Text>
                    <Text style={styles.infoValue}>{fmtDate(b.date)}</Text>
                  </View>
                  <View style={styles.infoCell}>
                    <Text style={styles.infoLabel}>TIME SLOT</Text>
                    <Text style={styles.infoValue}>{fmtTime(b.startTime)} - {fmtTime(b.endTime)}</Text>
                  </View>
                  <View style={styles.infoCell}>
                    <Text style={styles.infoLabel}>AMOUNT</Text>
                    <Text style={[styles.infoValue, { color: isCompleted ? Colors.primary : '#718096' }]}>
                      ৳{b.totalAmount.toLocaleString()}
                    </Text>
                  </View>
                </View>

                {/* Cancel reason */}
                {b.status === 'cancelled' && b.cancelReason ? (
                  <View style={styles.cancelReasonBox}>
                    <Icon name="information-circle" size={14} color={Colors.textTertiary} />
                    <Text style={styles.cancelReasonText}>{b.cancelReason}</Text>
                  </View>
                ) : null}

                {/* Card Action Row */}
                <View style={styles.cardActionRow}>
                  <Text style={styles.tapDetailsText}>Tap to manage & view details</Text>
                  <View style={{ flexDirection: 'row', gap: Spacing[2] }}>
                    <TouchableOpacity
                      style={styles.actionBtnSmall}
                      activeOpacity={0.8}
                      onPress={() => viewReceipt(b)}
                      disabled={receiptLoadingId === b.bookingId}
                    >
                      <Icon name="receipt-outline" size={13} color={Colors.primary} />
                      <Text style={styles.actionBtnSmallText}>
                        {receiptLoadingId === b.bookingId ? '...' : 'Receipt'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })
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
                    <Text style={styles.modalTitle}>{selectedBooking.teamName ?? 'Player Booking'}</Text>
                    <Text style={styles.modalSubId}>#{selectedBooking.bookingRef ?? selectedBooking.bookingId}</Text>
                  </View>
                  <TouchableOpacity onPress={() => setSelectedBooking(null)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                    <Icon name="close" size={22} color={Colors.textPrimary} />
                  </TouchableOpacity>
                </View>

                {/* Details list */}
                <View style={styles.modalDetailBox}>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Pitch / Court</Text>
                    <Text style={styles.detailVal}>{selectedBooking.pitchName}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Date & Time</Text>
                    <Text style={styles.detailVal}>{fmtDate(selectedBooking.date)}, {fmtTime(selectedBooking.startTime)} – {fmtTime(selectedBooking.endTime)}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Total Amount</Text>
                    <Text style={[styles.detailVal, { color: Colors.primary, fontFamily: Typography.Fonts.displayBold }]}>৳{selectedBooking.totalAmount.toLocaleString()}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Payment Method</Text>
                    <Text style={styles.detailVal}>{selectedBooking.paymentMethod.toUpperCase()} ({selectedBooking.paymentStatus.toUpperCase()})</Text>
                  </View>
                  {selectedBooking.phone ? (
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Phone</Text>
                      <Text style={styles.detailVal}>{selectedBooking.phone}</Text>
                    </View>
                  ) : null}
                </View>

                {/* Status Transitions */}
                <Text style={styles.sectionHeading}>Actions</Text>
                <View style={styles.modalActionButtons}>
                  {selectedBooking.status === 'pending_payment' && (
                    <TouchableOpacity
                      style={[styles.primaryActionBtn, actionLoading && styles.btnDisabled]}
                      onPress={() => handleUpdateStatus('confirmed', 'paid')}
                      disabled={actionLoading}
                    >
                      <Icon name="checkmark-circle" size={18} color="#fff" />
                      <Text style={styles.primaryActionBtnText}>Confirm & Mark Paid</Text>
                    </TouchableOpacity>
                  )}

                  {selectedBooking.status === 'confirmed' && (
                    <TouchableOpacity
                      style={[styles.primaryActionBtn, actionLoading && styles.btnDisabled]}
                      onPress={() => handleUpdateStatus('completed')}
                      disabled={actionLoading}
                    >
                      <Icon name="checkmark-done-circle" size={18} color="#fff" />
                      <Text style={styles.primaryActionBtnText}>Mark as Completed</Text>
                    </TouchableOpacity>
                  )}

                  <View style={{ flexDirection: 'row', gap: Spacing[2] }}>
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

                  {selectedBooking.status !== 'cancelled' && selectedBooking.status !== 'completed' && (
                    <TouchableOpacity
                      style={[styles.cancelBookingBtn, actionLoading && styles.btnDisabled]}
                      onPress={() =>
                        Alert.alert(
                          'Cancel Booking',
                          'Are you sure you want to cancel this booking? The slot will become available again.',
                          [
                            { text: 'Keep Booking', style: 'cancel' },
                            { text: 'Yes, Cancel', style: 'destructive', onPress: () => handleUpdateStatus('cancelled') },
                          ]
                        )
                      }
                      disabled={actionLoading}
                    >
                      <Icon name="close-circle" size={16} color="#E53E3E" />
                      <Text style={styles.cancelBookingBtnText}>Cancel Booking</Text>
                    </TouchableOpacity>
                  )}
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
              Send a push reminder or message to {selectedBooking?.teamName || 'the player'}.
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

  searchWrap: { flexDirection: 'row', alignItems: 'center', gap: Spacing[3], paddingHorizontal: Spacing[5], marginTop: Spacing[2], marginBottom: Spacing[3] },
  searchBar: { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.card, borderRadius: BorderRadius.xl, paddingHorizontal: Spacing[4], height: 46, gap: Spacing[2], borderWidth: 1, borderColor: Colors.borderLight },
  searchInput: { flex: 1, fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.sm, color: Colors.textPrimary },

  filterStrip: { paddingHorizontal: Spacing[5], gap: Spacing[2], marginBottom: Spacing[3] },
  filterChip: { paddingHorizontal: Spacing[3], paddingVertical: Spacing[1.5], borderRadius: BorderRadius.full, backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.borderLight },
  filterChipActive: { backgroundColor: Colors.primaryLight, borderColor: Colors.primary },
  filterChipText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.xs, color: Colors.textSecondary },
  filterChipTextActive: { color: Colors.primary, fontFamily: Typography.Fonts.bodyBold },

  dateFilterRow: { flexDirection: 'row', paddingHorizontal: Spacing[5], gap: Spacing[2], marginBottom: Spacing[4] },
  dateChip: { paddingHorizontal: Spacing[3], paddingVertical: 4, borderRadius: BorderRadius.md, backgroundColor: Colors.pageBg, borderWidth: 1, borderColor: Colors.borderLight },
  dateChipActive: { backgroundColor: Colors.card, borderColor: Colors.primary },
  dateChipText: { fontFamily: Typography.Fonts.bodyMedium, fontSize: 11, color: Colors.textTertiary },
  dateChipTextActive: { color: Colors.primary, fontFamily: Typography.Fonts.bodyBold },

  emptyWrap: { alignItems: 'center', paddingTop: Spacing[12], paddingHorizontal: Spacing[8], gap: Spacing[2] },
  emptyTitle: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  emptySubtitle: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, textAlign: 'center' },

  bookingCard: { marginHorizontal: Spacing[5], marginBottom: Spacing[3], backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], padding: Spacing[4], borderWidth: 1, borderColor: Colors.borderLight, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: Spacing[3] },
  playerIcon: { width: 44, height: 44, borderRadius: BorderRadius.xl, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  playerInfo: { flex: 1 },
  playerName: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  bookingId: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.textTertiary, marginTop: 1 },
  statusBadge: { paddingHorizontal: Spacing[3], paddingVertical: 4, borderRadius: BorderRadius.full },
  statusBadgeText: { fontFamily: Typography.Fonts.bodyBold, fontSize: 10, letterSpacing: 0.8 },

  divider: { height: 1, backgroundColor: Colors.borderLight, marginVertical: Spacing[3] },

  infoGrid: { flexDirection: 'row', justifyContent: 'space-between' },
  infoCell: { flex: 1 },
  infoLabel: { fontFamily: Typography.Fonts.bodyBold, fontSize: 9, color: Colors.textTertiary, letterSpacing: 1, marginBottom: 2 },
  infoValue: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.xs, color: Colors.textPrimary },

  cancelReasonBox: { flexDirection: 'row', alignItems: 'center', gap: Spacing[1.5], marginTop: Spacing[3], backgroundColor: '#FFF5F5', borderRadius: BorderRadius.md, paddingHorizontal: Spacing[3], paddingVertical: Spacing[1.5] },
  cancelReasonText: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: '#E53E3E' },

  cardActionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: Spacing[3], paddingTop: Spacing[2], borderTopWidth: 1, borderTopColor: Colors.borderLight },
  tapDetailsText: { fontFamily: Typography.Fonts.bodyMedium, fontSize: 11, color: Colors.textTertiary },
  actionBtnSmall: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: Colors.primaryLight, paddingHorizontal: Spacing[2.5], paddingVertical: 4, borderRadius: BorderRadius.md },
  actionBtnSmallText: { fontFamily: Typography.Fonts.bodyBold, fontSize: 11, color: Colors.primary },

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
  cancelBookingBtn: { height: 42, borderRadius: BorderRadius.xl, borderWidth: 1, borderColor: '#FED7D7', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing[1.5], backgroundColor: '#FFF5F5', marginTop: Spacing[1] },
  cancelBookingBtnText: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.xs, color: '#E53E3E' },
  btnDisabled: { opacity: 0.5 },

  notifyInputBox: { backgroundColor: Colors.pageBg, borderRadius: BorderRadius.xl, borderWidth: 1, borderColor: Colors.borderLight, padding: Spacing[3], minHeight: 90, marginBottom: Spacing[4] },
  notifyInput: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textPrimary, textAlignVertical: 'top' },
});
