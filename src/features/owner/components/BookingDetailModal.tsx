import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Modal,
  KeyboardAvoidingView,
  Platform,
  Linking,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { DataService } from '../../../services/data.service';
import type { Booking } from '../../../types/models';
import { shareBookingInvoice } from '../../../utils/bookingInvoice';

interface BookingDetailModalProps {
  booking: Booking | null;
  visible: boolean;
  onClose: () => void;
  onStatusUpdated?: (updatedBooking: Booking) => void;
}

export function fmtBookingDate(iso?: string): string {
  if (!iso) return 'N/A';
  const d = new Date(iso.includes('T') ? iso : `${iso}T00:00:00`);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
}

export function fmtBookingTime(t?: string): string {
  if (!t) return '--:--';
  if (t.includes('AM') || t.includes('PM')) return t;
  const parts = t.split(':');
  const h = parseInt(parts[0], 10);
  if (isNaN(h)) return t;
  const m = parts[1] || '00';
  return `${String(h > 12 ? h - 12 : h === 0 ? 12 : h).padStart(2, '0')}:${m} ${h >= 12 ? 'PM' : 'AM'}`;
}

export function getBookingPlayerName(b: Booking): string {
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

export function isBookingBookedStage(status?: string): boolean {
  return status === 'confirmed' || status === 'booked' || status === 'pending_payment';
}

export function BookingDetailModal({
  booking,
  visible,
  onClose,
  onStatusUpdated,
}: BookingDetailModalProps) {
  const insets = useSafeAreaInsets();
  const [actionLoading, setActionLoading] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  if (!booking) return null;

  const bookingId = booking.bookingId ?? (booking as any)._id;
  const bookingCode = booking.code ?? booking.bookingRef ?? bookingId;
  const isBooked = isBookingBookedStage(booking.status);
  const isCompleted = booking.status === 'completed';
  const isCancelled = booking.status === 'cancelled';
  const isMaintenance = booking.category === 'maintenance';
  const playerName = getBookingPlayerName(booking);
  const isPaid = booking.paymentStatus === 'paid';
  const phone = booking.phone || '';
  const totalAmt = booking.totalAmount ?? (booking as any).amount ?? 0;

  const handleCopyCode = async () => {
    await Clipboard.setStringAsync(String(bookingCode));
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleCall = () => {
    if (!phone) return;
    const cleanPhone = phone.replace(/[^0-9+]/g, '');
    Linking.openURL(`tel:${cleanPhone}`).catch(() => {
      Alert.alert('Dialer Error', 'Could not open phone dialer.');
    });
  };

  const handleUpdateStatus = async (
    newStatus: 'confirmed' | 'completed' | 'cancelled',
    newPaymentStatus?: 'paid'
  ) => {
    setActionLoading(true);
    try {
      await DataService.updateBookingStatus(bookingId, {
        status: newStatus,
        paymentStatus: newPaymentStatus,
      });

      const updated: Booking = {
        ...booking,
        status: newStatus,
        paymentStatus: newPaymentStatus ?? booking.paymentStatus,
      };

      onStatusUpdated?.(updated);

      Alert.alert(
        'Booking Updated',
        newStatus === 'completed'
          ? `Booking #${bookingCode} marked as Paid & Completed.`
          : newStatus === 'cancelled'
          ? `Booking #${bookingCode} has been cancelled.`
          : 'Booking has been confirmed.'
      );
    } catch {
      Alert.alert('Update Failed', 'Could not update booking status. Please try again.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDirectComplete = () => {
    Alert.alert(
      'Mark Paid & Completed',
      `Mark booking #${bookingCode} as Paid & Completed? Revenue will be recorded.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm & Complete',
          onPress: () => handleUpdateStatus('completed', 'paid'),
        },
      ]
    );
  };

  const handleDirectCancel = () => {
    Alert.alert(
      'Cancel Booking',
      `Are you sure you want to cancel booking #${bookingCode} and release this slot?`,
      [
        { text: 'Keep Booking', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: () => handleUpdateStatus('cancelled'),
        },
      ]
    );
  };

  const handleShareReceipt = async () => {
    try {
      await shareBookingInvoice(booking);
    } catch {
      Alert.alert('Receipt Error', 'Could not generate or share receipt.');
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.modalOverlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={onClose}
        />
        <View style={[styles.modalSheet, { paddingBottom: insets.bottom + Spacing[4] }]}>
          {/* Top Grabber */}
          <View style={styles.grabber} />

          {/* Clean Header: Customer & Code */}
          <View style={styles.modalHeader}>
            <View style={styles.modalHeaderLeft}>
              <Text style={styles.modalTitle} numberOfLines={1}>
                {playerName}
              </Text>
              <TouchableOpacity
                style={styles.codeRow}
                activeOpacity={0.7}
                onPress={handleCopyCode}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Text style={styles.modalSubId}>#{bookingCode}</Text>
                <Icon
                  name={copiedCode ? 'checkmark-circle' : 'copy-outline'}
                  size={13}
                  color={copiedCode ? '#059669' : Colors.textTertiary}
                />
                {copiedCode && <Text style={styles.copiedHint}>Copied</Text>}
              </TouchableOpacity>
            </View>

            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Close"
              onPress={onClose}
              style={styles.closeBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Icon name="close" size={18} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Status Badges Row */}
          <View style={styles.statusBadgesRow}>
            <View
              style={[
                styles.statusPill,
                isBooked
                  ? styles.pillBooked
                  : isCompleted
                  ? styles.pillCompleted
                  : styles.pillCancelled,
              ]}
            >
              <Text
                style={[
                  styles.statusPillText,
                  isBooked
                    ? styles.textBooked
                    : isCompleted
                    ? styles.textCompleted
                    : styles.textCancelled,
                ]}
              >
                {isBooked ? '● BOOKED' : isCompleted ? '✓ COMPLETED' : '✕ CANCELLED'}
              </Text>
            </View>

            {!isMaintenance && (
              <View style={[styles.payPill, isPaid ? styles.payPaid : styles.payUnpaid]}>
                <Text style={[styles.payPillText, isPaid ? styles.payTextPaid : styles.payTextUnpaid]}>
                  {isPaid ? 'PAID' : 'UNPAID'}
                </Text>
              </View>
            )}
          </View>

          {/* Essential Info Card */}
          <View style={styles.essentialBox}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Pitch / Court</Text>
              <Text style={styles.infoValue}>
                {booking.pitchName || (booking as any).pitch || 'Court A'}
                {booking.venueName ? ` (${booking.venueName})` : ''}
              </Text>
            </View>

            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Date &amp; Slot</Text>
              <Text style={styles.infoValue}>
                {fmtBookingDate(booking.date)} · {fmtBookingTime(booking.startTime || (booking as any).time)}
                {booking.endTime ? ` – ${fmtBookingTime(booking.endTime)}` : ''}
              </Text>
            </View>

            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Total Amount</Text>
              <Text style={[styles.infoValue, { color: Colors.primary, fontFamily: Typography.Fonts.displayBold }]}>
                {isMaintenance ? '৳0 (N/A)' : `৳${totalAmt.toLocaleString()} (${(booking.paymentMethod || 'cash').toUpperCase()})`}
              </Text>
            </View>

            {!isMaintenance && Number(booking.balanceDue ?? 0) > 0 ? (
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Collect in cash</Text>
                <Text style={[styles.infoValue, { color: Colors.primary, fontFamily: Typography.Fonts.displayBold }]}>
                  ৳{Number(booking.balanceDue).toLocaleString()} at the ground
                </Text>
              </View>
            ) : null}

            {phone ? (
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Customer Phone</Text>
                <View style={styles.phoneActionWrap}>
                  <Text style={styles.phoneText}>{phone}</Text>
                  <TouchableOpacity
                    style={styles.inlineCallBtn}
                    onPress={handleCall}
                    activeOpacity={0.7}
                    hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                  >
                    <Icon name="call" size={13} color="#059669" />
                    <Text style={styles.inlineCallText}>Call</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : null}

            {isCancelled && booking.cancelReason ? (
              <View style={[styles.infoRow, { borderTopWidth: 1, borderTopColor: Colors.borderLight, paddingTop: Spacing[2] }]}>
                <Text style={styles.infoLabel}>Cancel Reason</Text>
                <Text style={[styles.infoValue, { color: '#DC2626' }]}>{booking.cancelReason}</Text>
              </View>
            ) : null}
          </View>

          {/* Action Buttons: Only the Vital Ones */}
          <View style={styles.actionsWrap}>
            {isBooked ? (
              <>
                <TouchableOpacity
                  style={[styles.primaryActionBtn, actionLoading && styles.btnDisabled]}
                  onPress={handleDirectComplete}
                  disabled={actionLoading}
                  activeOpacity={0.8}
                >
                  <Icon name="checkmark-circle" size={18} color="#fff" />
                  <Text style={styles.primaryActionBtnText}>
                    {actionLoading ? 'Updating...' : 'Mark Paid & Completed'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.cancelActionBtn, actionLoading && styles.btnDisabled]}
                  onPress={handleDirectCancel}
                  disabled={actionLoading}
                  activeOpacity={0.8}
                >
                  <Icon name="close-circle-outline" size={16} color="#DC2626" />
                  <Text style={styles.cancelActionBtnText}>Cancel Booking</Text>
                </TouchableOpacity>
              </>
            ) : isCompleted ? (
              <TouchableOpacity
                style={styles.receiptActionBtn}
                onPress={handleShareReceipt}
                activeOpacity={0.8}
              >
                <Icon name="receipt-outline" size={16} color={Colors.primary} />
                <Text style={styles.receiptActionBtnText}>View &amp; Share Receipt</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.cancelledNoticeBox}>
                <Icon name="close-circle" size={18} color="#DC2626" />
                <Text style={styles.cancelledNoticeText}>Booking cancelled · Slot released</Text>
              </View>
            )}
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: { flex: 1, justifyContent: 'flex-end' },
  modalBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.5)' },
  modalSheet: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: Spacing[5],
    paddingTop: Spacing[3],
  },
  grabber: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.borderLight,
    alignSelf: 'center',
    marginBottom: Spacing[3],
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing[2],
  },
  modalHeaderLeft: { flex: 1, paddingRight: Spacing[2] },
  modalTitle: {
    fontFamily: Typography.Fonts.displayBold,
    fontSize: Typography.fontSize.lg,
    color: Colors.textPrimary,
  },
  codeRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 },
  modalSubId: {
    fontFamily: Typography.Fonts.bodySemiBold,
    fontSize: Typography.fontSize.xs,
    color: Colors.textTertiary,
  },
  copiedHint: {
    fontFamily: Typography.Fonts.bodyBold,
    fontSize: 10,
    color: '#059669',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.pageBg,
    alignItems: 'center',
    justifyContent: 'center',
  },

  statusBadgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[1.5],
    marginBottom: Spacing[3],
  },
  statusPill: {
    paddingHorizontal: Spacing[2.5],
    paddingVertical: 3,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  pillBooked: { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' },
  pillCompleted: { backgroundColor: '#F3F4F6', borderColor: '#E5E7EB' },
  pillCancelled: { backgroundColor: '#FEF2F2', borderColor: '#FECACA' },
  statusPillText: { fontFamily: Typography.Fonts.bodyBold, fontSize: 10, letterSpacing: 0.4 },
  textBooked: { color: '#059669' },
  textCompleted: { color: '#4B5563' },
  textCancelled: { color: '#DC2626' },

  payPill: {
    paddingHorizontal: Spacing[2],
    paddingVertical: 3,
    borderRadius: BorderRadius.full,
  },
  payPaid: { backgroundColor: '#ECFDF5' },
  payUnpaid: { backgroundColor: '#FFFBEB' },
  payPillText: { fontSize: 10, fontFamily: Typography.Fonts.bodyBold },
  payTextPaid: { color: '#059669' },
  payTextUnpaid: { color: '#D97706' },

  // Essential Details Card
  essentialBox: {
    backgroundColor: Colors.pageBg,
    borderRadius: BorderRadius.xl,
    padding: Spacing[3],
    gap: Spacing[2.5],
    marginBottom: Spacing[4],
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  infoLabel: {
    fontFamily: Typography.Fonts.bodyMedium,
    fontSize: Typography.fontSize.xs,
    color: Colors.textTertiary,
  },
  infoValue: {
    fontFamily: Typography.Fonts.bodySemiBold,
    fontSize: Typography.fontSize.xs,
    color: Colors.textPrimary,
    textAlign: 'right',
    flex: 1,
    paddingLeft: Spacing[2],
  },

  phoneActionWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  phoneText: {
    fontFamily: Typography.Fonts.bodySemiBold,
    fontSize: Typography.fontSize.xs,
    color: Colors.textPrimary,
  },
  inlineCallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  inlineCallText: {
    fontFamily: Typography.Fonts.bodyBold,
    fontSize: 10,
    color: '#059669',
  },

  // Actions
  actionsWrap: { gap: Spacing[2] },
  primaryActionBtn: {
    backgroundColor: Colors.primary,
    minHeight: 44,
    borderRadius: BorderRadius.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing[1.5],
  },
  primaryActionBtnText: {
    fontFamily: Typography.Fonts.bodyBold,
    fontSize: Typography.fontSize.sm,
    color: '#fff',
  },
  cancelActionBtn: {
    minHeight: 40,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: '#FECACA',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing[1.5],
    backgroundColor: '#FEF2F2',
  },
  cancelActionBtnText: {
    fontFamily: Typography.Fonts.bodyBold,
    fontSize: Typography.fontSize.xs,
    color: '#DC2626',
  },
  receiptActionBtn: {
    minHeight: 44,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing[1.5],
    backgroundColor: Colors.primaryLight,
  },
  receiptActionBtnText: {
    fontFamily: Typography.Fonts.bodyBold,
    fontSize: Typography.fontSize.xs,
    color: Colors.primary,
  },
  cancelledNoticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: Spacing[2],
    backgroundColor: '#FEF2F2',
    borderRadius: BorderRadius.lg,
  },
  cancelledNoticeText: {
    fontFamily: Typography.Fonts.bodySemiBold,
    fontSize: Typography.fontSize.xs,
    color: '#DC2626',
  },
  btnDisabled: { opacity: 0.5 },
});
