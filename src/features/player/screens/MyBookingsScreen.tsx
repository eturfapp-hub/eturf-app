import React, { useState, useCallback } from 'react';
import { View, Text, Image, ScrollView, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { Badge } from '../../../components/ui/Badge';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';
import { ErrorState } from '../../../components/shared/ErrorState';
import { errorMessage } from '../../../utils/errors';
import { DataService } from '../../../services/data.service';
import type { Booking } from '../../../types/models';
import { useAuthStore } from '../../../store/authStore';
import { printBookingInvoice, shareBookingInvoice } from '../../../utils/bookingInvoice';
import { bookingBadge, cashNote, paymentPhase } from '../../../utils/payment';

const TABS = ['Upcoming', 'Past'] as const;

const fmtDate = (iso: string) => {
  const d = new Date(iso);
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};
const fmtTime = (t: string) => {
  const h = parseInt(t.split(':')[0], 10);
  return `${String(h > 12 ? h - 12 : h).padStart(2, '0')}:00 ${h >= 12 ? 'PM' : 'AM'}`;
};

export default function MyBookingsScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const { isLoggedIn } = useAuthStore();
  const [tab, setTab] = useState<string>('Upcoming');
  const [loading, setLoading] = useState(true);
  const [allBookings, setAllBookings] = useState<Booking[]>([]);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const [loadError, setLoadError] = useState<string | null>(null);

  const refresh = () => {
    setLoadError(null);
    return DataService.getBookings()
      .then(setAllBookings)
      .catch((e) => setLoadError(errorMessage(e, 'Could not load your bookings.')))
      .finally(() => setLoading(false));
  };
  // Refetch on focus (not just mount) so a review submitted on RateMatch or a cancellation
  // is reflected here on return, instead of showing stale hasReview/status.
  useFocusEffect(useCallback(() => { refresh(); }, []));

  const upcoming = allBookings.filter((b) => b.status === 'confirmed' || b.status === 'pending_payment');
  const past = allBookings.filter((b) => b.status === 'completed' || b.status === 'cancelled');
  const list = tab === 'Upcoming' ? upcoming : past;

  const confirmCancel = (booking: Booking) => {
    Alert.alert(
      'Cancel Booking',
      `Are you sure you want to cancel your booking at ${booking.venueName}?`,
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: () => {
            setCancellingId(booking.bookingId);
            DataService.cancelBooking(booking.bookingId)
              .then(refresh)
              .catch((e) => Alert.alert('Could not cancel', errorMessage(e, 'Please try again.')))
              .finally(() => setCancellingId(null));
          },
        },
      ],
    );
  };

  if (!isLoggedIn) {
    return (
      <View style={styles.screen}>
        <View style={{ paddingTop: insets.top }}>
          <ScreenHeader title="My Bookings" />
        </View>
        <View style={styles.guestContainer}>
          <View style={styles.guestIconBg}>
            <Icon name="calendar-outline" size={36} color={Colors.primary} />
          </View>
          <Text style={styles.guestTitle}>No bookings yet</Text>
          <Text style={styles.guestSub}>Sign in to see your upcoming and past bookings all in one place.</Text>
          <TouchableOpacity
            style={styles.guestBtn}
            activeOpacity={0.85}
            onPress={() => navigation.navigate('Auth')}
          >
            <Text style={styles.guestBtnText}>Sign In / Register</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader title="My Bookings" onBack={() => navigation.goBack()} />
      </View>

      {/* Segmented control */}
      <View style={styles.segment}>
        {TABS.map((t) => (
          <TouchableOpacity key={t} style={[styles.segItem, tab === t && styles.segItemActive]} onPress={() => setTab(t)}>
            <Text style={[styles.segText, tab === t && styles.segTextActive]}>{t}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: Spacing[5], paddingBottom: Spacing[10] }}>
        {loading ? (
          <LoadingSpinner message="Loading your bookings..." style={{ paddingVertical: Spacing[12] }} />
        ) : loadError && allBookings.length === 0 ? (
          <ErrorState message={loadError} onRetry={() => { setLoading(true); refresh(); }} />
        ) : (
          <>
            {list.map((b) => (
              <BookingCard
                key={b.bookingId}
                booking={b}
                cancelling={cancellingId === b.bookingId}
                onRate={() => navigation.navigate('RateMatch', { bookingId: b.bookingId })}
                onCancel={() => confirmCancel(b)}
                onPay={() => (navigation as any).navigate('BookingPayment', { bookingId: b.bookingId })}
              />
            ))}
            {list.length === 0 && (
              <View style={styles.empty}>
                <Icon name="calendar-outline" size={40} color={Colors.textTertiary} />
                <Text style={styles.emptyText}>No {tab.toLowerCase()} bookings yet</Text>
              </View>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

function BookingCard({ booking, onRate, onCancel, onPay, cancelling }: { booking: Booking; onRate: () => void; onCancel: () => void; onPay: () => void; cancelling: boolean }) {
  const isCancellable = booking.status === 'confirmed';
  const isPast = booking.status === 'completed';
  // Only a payment we have actually received gets an invoice: not one still waiting to be checked.
  const hasInvoice = booking.paymentStatus === 'paid' || booking.paymentStatus === 'refunded';
  const badge = bookingBadge(booking);
  const phase = paymentPhase(booking);
  const cash = booking.status === 'confirmed' ? cashNote(booking) : '';

  return (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <Badge label={badge.label} variant={badge.variant} />
      </View>

      <View style={styles.cardBody}>
        {booking.venueCoverImage ? (
          <Image source={{ uri: booking.venueCoverImage }} style={styles.thumb} />
        ) : (
          <View style={[styles.thumb, styles.thumbPlaceholder]}>
            <Icon name="image-outline" size={22} color={Colors.textTertiary} />
          </View>
        )}
        <View style={{ flex: 1 }}>
          <Text style={styles.venueName}>{booking.venueName}</Text>
          <View style={styles.metaRow}><Icon name="calendar-outline" size={14} color={Colors.textSecondary} /><Text style={styles.meta}>{fmtDate(booking.date)}</Text></View>
          <View style={styles.metaRow}><Icon name="time-outline" size={14} color={Colors.textSecondary} /><Text style={styles.meta}>{fmtTime(booking.startTime)} - {fmtTime(booking.endTime)}</Text></View>
        </View>
      </View>

      {cash ? <Text style={styles.cashNote}>{cash}</Text> : null}
      <View style={styles.divider} />
      <View style={styles.cardFoot}>
        <Text style={styles.bookingId}>ID: #{booking.bookingRef ?? booking.bookingId}</Text>
        {isCancellable && (
          <TouchableOpacity onPress={onCancel} disabled={cancelling}>
            <Text style={styles.cancel}>{cancelling ? 'Cancelling…' : 'Cancel Booking'}</Text>
          </TouchableOpacity>
        )}
        {(phase === 'pay' || phase === 'retry' || phase === 'review') && (
          <TouchableOpacity onPress={onPay} accessibilityRole="button" accessibilityLabel={phase === 'review' ? 'View payment status' : 'Pay for this booking'}>
            <Text style={styles.rate}>{phase === 'review' ? 'View payment' : phase === 'retry' ? 'Send payment again' : 'Pay now'}</Text>
          </TouchableOpacity>
        )}
        {isPast && !booking.hasReview && <TouchableOpacity onPress={onRate}><Text style={styles.rate}>Rate Your Match</Text></TouchableOpacity>}
      </View>

      {hasInvoice && (
        <View style={styles.invoiceRow}>
          <TouchableOpacity style={styles.invoiceBtn} activeOpacity={0.7} onPress={() => printBookingInvoice(booking)}>
            <Icon name="print-outline" size={16} color={Colors.textPrimary} />
            <Text style={styles.invoiceBtnText}>Print Invoice</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.invoiceBtn} activeOpacity={0.7} onPress={() => shareBookingInvoice(booking)}>
            <Icon name="share-social-outline" size={16} color={Colors.primary} />
            <Text style={[styles.invoiceBtnText, { color: Colors.primary }]}>Share</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}


const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  segment: { flexDirection: 'row', backgroundColor: Colors.sectionBg, borderRadius: BorderRadius.xl, padding: 4, marginHorizontal: Spacing[5], marginTop: Spacing[2] },
  segItem: { flex: 1, paddingVertical: Spacing[3], borderRadius: BorderRadius.lg, alignItems: 'center' },
  segItemActive: { backgroundColor: Colors.card, shadowColor: Colors.textPrimary, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 6, elevation: 2 },
  segText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textTertiary },
  segTextActive: { color: Colors.primary },

  card: { backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], padding: Spacing[4], marginBottom: Spacing[4], shadowColor: Colors.textPrimary, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.05, shadowRadius: 16, elevation: 2 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing[3] },
  cardBody: { flexDirection: 'row', gap: Spacing[3] },
  thumb: { width: 64, height: 64, borderRadius: BorderRadius.lg, backgroundColor: Colors.interactive },
  thumbPlaceholder: { alignItems: 'center', justifyContent: 'center' },
  venueName: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.lg, color: Colors.textPrimary, marginBottom: 4 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  meta: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary },

  divider: { height: 1, backgroundColor: Colors.borderLight, marginVertical: Spacing[3] },
  cardFoot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  bookingId: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.xs, color: Colors.textTertiary },
  cancel: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.error },
  cashNote: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.sm, color: Colors.primary, marginTop: Spacing[3] },
  rate: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.primary },

  invoiceRow: { flexDirection: 'row', gap: Spacing[3], marginTop: Spacing[3] },
  invoiceBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: Spacing[2], borderRadius: BorderRadius.lg, backgroundColor: Colors.sectionBg },
  invoiceBtnText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.textPrimary },

  empty: { alignItems: 'center', paddingTop: Spacing[16], gap: Spacing[3] },
  emptyText: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.base, color: Colors.textTertiary },

  guestContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing[8] },
  guestIconBg: { width: 88, height: 88, borderRadius: 44, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing[5] },
  guestTitle: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.xl, color: Colors.textPrimary, letterSpacing: -0.3, marginBottom: Spacing[3], textAlign: 'center' },
  guestSub: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.base, color: Colors.textSecondary, textAlign: 'center', lineHeight: 22, marginBottom: Spacing[6] },
  guestBtn: { width: '100%', backgroundColor: Colors.primary, borderRadius: BorderRadius['2xl'], height: 54, alignItems: 'center', justifyContent: 'center', shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25, shadowRadius: 12, elevation: 4 },
  guestBtnText: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.base, color: '#fff' },
});
