import React, { useState, useEffect } from 'react';
import { View, Text, Image, ScrollView, TouchableOpacity, StyleSheet, Linking, Alert, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CommonActions } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { printBookingInvoice } from '../../../utils/bookingInvoice';
import type { PlayerHomeScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { Button } from '../../../components/ui/Button';
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';
import { ErrorState } from '../../../components/shared/ErrorState';
import { errorMessage } from '../../../utils/errors';
import { DataService } from '../../../services/data.service';
import { useAuthStore } from '../../../store/authStore';

type Props = PlayerHomeScreenProps<'BookingConfirm'>;

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  bkash: 'bKash', nagad: 'Nagad', card: 'Card', cash: 'Cash',
};

function formatDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

function formatTime(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  if (isNaN(h)) return hhmm;
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(hour12).padStart(2, '0')}:${String(m ?? 0).padStart(2, '0')} ${period}`;
}

export default function BookingConfirmScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { user } = useAuthStore();
  const [booking, setBooking] = useState<any>(null);
  const [imageFailed, setImageFailed] = useState(false);
  const compact = height < 740;

  const [loadError, setLoadError] = useState<string | null>(null);

  const loadBooking = () => {
    setLoadError(null);
    DataService.getBookings()
      .then((list) => {
        const found = list.find((b: any) => b.bookingId === route.params.bookingId || b._id === route.params.bookingId);
        if (found) setBooking(found);
        else setLoadError('We could not find this booking in your account yet.');
      })
      .catch((e) => setLoadError(errorMessage(e, 'Could not load your booking confirmation.')));
  };

  useEffect(() => {
    loadBooking();
  }, []);

  const goHome = () =>
    navigation.dispatch(CommonActions.navigate({ name: 'Home' }));

  const printReceipt = () => {
    if (booking) printBookingInvoice(booking);
  };

  const shareViaWhatsApp = async () => {
    if (!booking) return;
    const message =
      `🏟️ Booking Confirmed!\n\n` +
      `${booking.venueName}\n` +
      `📍 ${booking.venueAddress}\n` +
      `📅 ${formatDate(booking.date)}\n` +
      `⏰ ${formatTime(booking.startTime)} – ${formatTime(booking.endTime)}\n` +
      `💰 Total: BDT ${Number(booking.totalAmount ?? 0).toLocaleString()}\n\n` +
      `Booking ID: ${booking.bookingId ?? booking._id ?? ''}`;
    const encoded = encodeURIComponent(message);
    try {
      await Linking.openURL(`whatsapp://send?text=${encoded}`);
    } catch {
      try {
        await Linking.openURL(`https://wa.me/?text=${encoded}`);
      } catch {
        Alert.alert('WhatsApp not available', 'Please install WhatsApp to share your receipt.');
      }
    }
  };

  if (!booking) {
    return (
      <View style={styles.screen}>
        {loadError ? (
          <View style={{ flex: 1, justifyContent: 'center' }}>
            <ErrorState message={`${loadError} Your booking is safe: you can find it under My Bookings.`} onRetry={loadBooking} />
            <TouchableOpacity onPress={goHome} style={{ alignSelf: 'center', padding: Spacing[3] }}>
              <Text style={{ color: Colors.primary, fontFamily: Typography.Fonts.bodyBold }}>Back to home</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <LoadingSpinner fullScreen message="Loading booking confirmation..." />
        )}
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.screen}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + (compact ? Spacing[3] : Spacing[5]), paddingBottom: insets.bottom + (compact ? Spacing[2] : Spacing[4]) }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.successHeader, compact && styles.successHeaderCompact]}>
          <View style={[styles.markGlow, compact && styles.markGlowCompact]}>
            <View style={styles.mark}>
              <Icon name="checkmark" size={compact ? 27 : 32} color={Colors.white} />
            </View>
          </View>
          <View style={styles.successCopy}>
            <View style={styles.confirmedBadge}>
              <Text style={styles.confirmedBadgeText}>BOOKING CONFIRMED</Text>
            </View>
            <Text style={styles.title}>You're booked!</Text>
            <Text style={styles.subtitle}>Your next game is all set.</Text>
          </View>
        </View>

        <View style={[styles.emailNotice, route.params.receiptEmailSent ? styles.emailNoticeSuccess : styles.emailNoticeWarning]}>
          <Icon
            name={route.params.receiptEmailSent ? 'mail-outline' : 'alert-circle-outline'}
            size={18}
            color={route.params.receiptEmailSent ? Colors.primary : Colors.textSecondary}
          />
          <Text style={styles.emailNoticeText} numberOfLines={2}>
            {route.params.receiptEmailSent
              ? `Receipt sent to ${(user as any)?.email ?? 'your email'}.`
              : 'Email receipt could not be sent. Print or share a copy below.'}
          </Text>
        </View>

        <View style={[styles.receipt, compact && styles.receiptCompact]}>
          <View style={[styles.receiptImgWrap, compact && styles.receiptImgWrapCompact]}>
            {booking.venueCoverImage && !imageFailed ? (
              <Image
                source={{ uri: booking.venueCoverImage }}
                style={styles.receiptImg}
                resizeMode="cover"
                onError={() => setImageFailed(true)}
              />
            ) : null}
            <LinearGradient
              colors={['rgba(13,59,32,0.12)', 'rgba(13,59,32,0.92)']}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
              style={styles.receiptGradient}
            />
            {(!booking.venueCoverImage || imageFailed) && (
              <View style={styles.receiptImageFallback}>
                <Icon name="football" size={38} color="rgba(255,255,255,0.45)" />
              </View>
            )}
            <View style={styles.receiptOverlay}>
              <Text style={styles.receiptVenue} numberOfLines={1}>{booking.venueName}</Text>
              <View style={styles.receiptLoc}>
                <Icon name="location" size={13} color={Colors.white} />
                <Text style={styles.receiptLocText} numberOfLines={1}>{booking.venueAddress}</Text>
              </View>
            </View>
          </View>

          <View style={[styles.receiptBody, compact && styles.receiptBodyCompact]}>
            <View style={styles.dtRow}>
              <View style={styles.dtBox}>
                <Text style={styles.detailLabel}>DATE</Text>
                <View style={styles.dtVal}><Icon name="calendar-outline" size={15} color={Colors.primary} /><Text style={styles.dtText}>{formatDate(booking.date)}</Text></View>
              </View>
              <View style={styles.dtBox}>
                <Text style={styles.detailLabel}>TIME</Text>
                <View style={styles.dtVal}><Icon name="time-outline" size={15} color={Colors.primary} /><Text style={styles.dtText}>{formatTime(booking.startTime)} – {formatTime(booking.endTime)}</Text></View>
              </View>
            </View>

            <View style={styles.pitchRow}>
              <Icon name="football-outline" size={16} color={Colors.primary} />
              <Text style={styles.pitchLabel}>Pitch</Text>
              <Text style={styles.pitchName} numberOfLines={1}>{booking.pitchName || 'Selected pitch'}</Text>
            </View>

            <View style={[styles.divider, compact && styles.dividerCompact]} />
            <View style={styles.bookingMeta}>
              <View style={styles.payRow}>
                <Text style={styles.payLabel}>Paid with</Text>
                <View style={styles.payVal}>
                  <View style={styles.bkashTag}><Text style={styles.bkashText}>{PAYMENT_METHOD_LABELS[booking.paymentMethod] ?? booking.paymentMethod}</Text></View>
                  {booking.paymentRef ? <Text style={styles.payRef} numberOfLines={1}>{booking.paymentRef}</Text> : null}
                </View>
              </View>
              <View style={[styles.payRow, styles.totalRow]}>
                <Text style={styles.payLabel}>{Number(booking.balanceDue ?? 0) > 0 ? 'Paid online' : 'Total paid'}</Text>
                <Text style={styles.totalPrice}>BDT {Number(booking.depositAmount ?? booking.totalAmount ?? 0).toLocaleString()}</Text>
              </View>
              {Number(booking.balanceDue ?? 0) > 0 ? (
                <View style={styles.payRow}>
                  <Text style={styles.payLabel}>Pay at the ground</Text>
                  <Text style={styles.payRef}>BDT {Number(booking.balanceDue).toLocaleString()} cash</Text>
                </View>
              ) : null}
            </View>
            <Text style={styles.bookingId} numberOfLines={1}>BOOKING ID  ·  {booking.bookingId ?? booking._id ?? '—'}</Text>
          </View>
        </View>

        <View style={styles.actionRow}>
          <TouchableOpacity style={styles.actionBtn} onPress={printReceipt} activeOpacity={0.7}>
            <Icon name="print-outline" size={18} color={Colors.textPrimary} />
            <Text style={styles.actionBtnText}>Print</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.actionBtn, styles.whatsappBtn]} onPress={shareViaWhatsApp} activeOpacity={0.7}>
            <Icon name="logo-whatsapp" size={18} color={Colors.white} />
            <Text style={[styles.actionBtnText, styles.whatsappBtnText]}>Share receipt</Text>
          </TouchableOpacity>
        </View>

        <Button
          label="View My Bookings"
          size="lg"
          rightIcon={<Icon name="arrow-forward" size={18} color={Colors.white} />}
          onPress={() => navigation.getParent()?.navigate('BookingsTab')}
          style={styles.bookingsButton}
        />
        <TouchableOpacity onPress={goHome} style={styles.homeLink}>
          <Text style={styles.homeLinkText}>Back to Home</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },
  content: { flexGrow: 1, justifyContent: 'space-between', paddingHorizontal: Spacing[5], gap: Spacing[4] },
  successHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing[4] },
  successHeaderCompact: { gap: Spacing[3] },
  markGlow: { width: 68, height: 68, borderRadius: 34, backgroundColor: Colors.successLight, alignItems: 'center', justifyContent: 'center' },
  markGlowCompact: { width: 56, height: 56, borderRadius: 28 },
  mark: { width: 48, height: 48, borderRadius: 24, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  successCopy: { flex: 1 },
  confirmedBadge: { alignSelf: 'flex-start', backgroundColor: Colors.successLight, borderRadius: 999, paddingHorizontal: Spacing[2], paddingVertical: 3, marginBottom: 3 },
  confirmedBadgeText: { fontFamily: Typography.Fonts.bodyBold, fontSize: 9, color: Colors.primary, letterSpacing: 0.8 },
  title: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['2xl'], color: Colors.textPrimary, letterSpacing: -0.7 },
  subtitle: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, marginTop: 2 },
  emailNotice: { flexDirection: 'row', alignItems: 'center', gap: Spacing[3], borderRadius: BorderRadius.xl, paddingHorizontal: Spacing[4], paddingVertical: Spacing[3], borderWidth: 1, borderColor: Colors.borderLight },
  emailNoticeSuccess: { backgroundColor: Colors.successLight },
  emailNoticeWarning: { backgroundColor: Colors.sectionBg },
  emailNoticeText: { flex: 1, fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.sm, color: Colors.textPrimary, lineHeight: 19 },

  receipt: { backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], overflow: 'hidden', borderWidth: 1, borderColor: Colors.borderLight, shadowColor: Colors.textPrimary, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.08, shadowRadius: 16, elevation: 3 },
  receiptCompact: { borderRadius: BorderRadius.xl },
  receiptImgWrap: { height: 120, backgroundColor: Colors.primaryDark },
  receiptImgWrapCompact: { height: 100 },
  receiptImg: { ...StyleSheet.absoluteFillObject },
  receiptGradient: { ...StyleSheet.absoluteFillObject },
  receiptImageFallback: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  receiptOverlay: { position: 'absolute', bottom: 0, left: 0, right: 0, paddingHorizontal: Spacing[4], paddingVertical: Spacing[3] },
  receiptVenue: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.lg, color: Colors.white },
  receiptLoc: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  receiptLocText: { flex: 1, fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.white },
  receiptBody: { padding: Spacing[4] },
  receiptBodyCompact: { padding: Spacing[3] },
  dtRow: { flexDirection: 'row', gap: Spacing[3] },
  dtBox: { flex: 1, backgroundColor: Colors.sectionBg, borderRadius: BorderRadius.lg, padding: Spacing[3] },
  detailLabel: { fontFamily: Typography.Fonts.bodyBold, fontSize: 10, color: Colors.textSecondary, letterSpacing: 0.7 },
  dtVal: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  dtText: { flexShrink: 1, fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.textPrimary },
  pitchRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2], marginTop: Spacing[3], paddingHorizontal: Spacing[3], paddingVertical: Spacing[2], backgroundColor: Colors.surfaceAlt, borderRadius: BorderRadius.lg },
  pitchLabel: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary },
  pitchName: { flex: 1, textAlign: 'right', fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.textPrimary },
  divider: { height: 1, backgroundColor: Colors.borderLight, marginVertical: Spacing[3] },
  dividerCompact: { marginVertical: Spacing[2] },
  bookingMeta: { gap: Spacing[2] },
  payRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing[2] },
  totalRow: { marginTop: Spacing[1] },
  payLabel: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary },
  payVal: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  bkashTag: { backgroundColor: '#E2136E', borderRadius: 5, paddingHorizontal: 7, paddingVertical: 3 },
  bkashText: { fontFamily: Typography.Fonts.bodyBold, fontSize: 11, color: Colors.white },
  payRef: { flexShrink: 1, fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.xs, color: Colors.textSecondary },
  totalPrice: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.lg, color: Colors.primary },
  bookingId: { fontFamily: Typography.Fonts.bodyMedium, fontSize: 10, color: Colors.textSecondary, letterSpacing: 0.35, marginTop: Spacing[3] },

  actionRow: { flexDirection: 'row', gap: Spacing[3] },
  actionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: Spacing[3], borderRadius: BorderRadius.xl, backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.borderLight },
  actionBtnText: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.textPrimary },
  whatsappBtn: { backgroundColor: '#25D366', borderColor: '#25D366' },
  whatsappBtnText: { color: Colors.white },
  bookingsButton: { marginTop: Spacing[1] },
  homeLink: { alignItems: 'center', paddingVertical: Spacing[2] },
  homeLinkText: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.textSecondary },
});
