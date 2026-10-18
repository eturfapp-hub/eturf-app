import React, { useState, useEffect } from 'react';
import { View, Text, Image, ScrollView, TouchableOpacity, StyleSheet, Linking, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CommonActions } from '@react-navigation/native';
import { printBookingInvoice } from '../../../utils/bookingInvoice';
import type { PlayerHomeScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { Button } from '../../../components/ui/Button';
import { SectionLabel } from '../../../components/ui/SectionLabel';
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';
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
  const { user } = useAuthStore();
  const [booking, setBooking] = useState<any>(null);

  useEffect(() => {
    DataService.getBookings().then((list) => {
      const found = list.find((b: any) => b.bookingId === route.params.bookingId || b._id === route.params.bookingId);
      if (found) setBooking(found);
    }).catch(() => {});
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
        <LoadingSpinner fullScreen message="Loading booking confirmation..." />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: insets.top + Spacing[8], paddingHorizontal: Spacing[5], paddingBottom: Spacing[6], flexGrow: 1 }}>
        {/* Success mark */}
        <View style={styles.markWrap}>
          <View style={styles.markGlow}>
            <View style={styles.mark}>
              <Icon name="checkmark" size={42} color={Colors.white} />
            </View>
          </View>
        </View>

        <Text style={styles.title}>Booking Confirmed!</Text>
        <Text style={styles.subtitle}>
          You're all set! We've sent the receipt to{'\n'}
          <Text style={styles.email}>{(user as any)?.email ?? ''}</Text>
        </Text>

        {/* Receipt card */}
        <View style={styles.receipt}>
          <View style={styles.receiptImgWrap}>
            <Image source={{ uri: booking.venueCoverImage ?? undefined }} style={styles.receiptImg} />
            <View style={styles.receiptOverlay}>
              <Text style={styles.receiptVenue}>{booking.venueName}</Text>
              <View style={styles.receiptLoc}>
                <Icon name="location" size={13} color={Colors.white} />
                <Text style={styles.receiptLocText}>{booking.venueAddress}</Text>
              </View>
            </View>
          </View>

          <View style={styles.receiptBody}>
            <View style={styles.dtRow}>
              <View style={styles.dtBox}>
                <SectionLabel>Date</SectionLabel>
                <View style={styles.dtVal}><Icon name="calendar-outline" size={15} color={Colors.primary} /><Text style={styles.dtText}>{formatDate(booking.date)}</Text></View>
              </View>
              <View style={styles.dtBox}>
                <SectionLabel>Time</SectionLabel>
                <View style={styles.dtVal}><Icon name="time-outline" size={15} color={Colors.primary} /><Text style={styles.dtText}>{formatTime(booking.startTime)}</Text></View>
              </View>
            </View>

            <View style={styles.divider} />
            <View style={styles.payRow}>
              <Text style={styles.payLabel}>Payment Method</Text>
              <View style={styles.payVal}>
                <View style={styles.bkashTag}><Text style={styles.bkashText}>{PAYMENT_METHOD_LABELS[booking.paymentMethod] ?? booking.paymentMethod}</Text></View>
                <Text style={styles.payRef}>{booking.paymentRef ?? '—'}</Text>
              </View>
            </View>
            <View style={styles.payRow}>
              <Text style={styles.payLabel}>Total Price</Text>
              <Text style={styles.totalPrice}>BDT {booking.totalAmount.toLocaleString()}</Text>
            </View>
          </View>
        </View>

        {/* Receipt actions */}
        <View style={styles.actionRow}>
          <TouchableOpacity style={styles.actionBtn} onPress={printReceipt} activeOpacity={0.7}>
            <Icon name="print-outline" size={18} color={Colors.textPrimary} />
            <Text style={styles.actionBtnText}>Print Receipt</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.actionBtn, styles.whatsappBtn]} onPress={shareViaWhatsApp} activeOpacity={0.7}>
            <Icon name="logo-whatsapp" size={18} color={Colors.white} />
            <Text style={[styles.actionBtnText, styles.whatsappBtnText]}>Share</Text>
          </TouchableOpacity>
        </View>

        <View style={{ flex: 1 }} />

        <Button
          label="View My Bookings"
          size="lg"
          rightIcon={<Icon name="arrow-forward" size={18} color={Colors.white} />}
          onPress={() => navigation.getParent()?.navigate('BookingsTab')}
          style={{ marginTop: Spacing[6] }}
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

  markWrap: { alignItems: 'center', marginBottom: Spacing[6] },
  markGlow: { width: 120, height: 120, borderRadius: 60, backgroundColor: Colors.successLight, alignItems: 'center', justifyContent: 'center' },
  mark: { width: 84, height: 84, borderRadius: 42, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },

  title: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['3xl'], color: Colors.textPrimary, textAlign: 'center', letterSpacing: -0.6 },
  subtitle: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.base, color: Colors.textSecondary, textAlign: 'center', lineHeight: 22, marginTop: Spacing[2], marginBottom: Spacing[7] },
  email: { fontFamily: Typography.Fonts.bodyBold, color: Colors.textPrimary },

  receipt: { backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], overflow: 'hidden', shadowColor: Colors.textPrimary, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.06, shadowRadius: 20, elevation: 3 },
  receiptImgWrap: { height: 130, backgroundColor: Colors.interactive },
  receiptImg: { width: '100%', height: '100%' },
  receiptOverlay: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: Spacing[4], backgroundColor: 'rgba(0,0,0,0.35)' },
  receiptVenue: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.lg, color: Colors.white },
  receiptLoc: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  receiptLocText: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.white },

  receiptBody: { padding: Spacing[5] },
  dtRow: { flexDirection: 'row', gap: Spacing[3] },
  dtBox: { flex: 1, backgroundColor: Colors.sectionBg, borderRadius: BorderRadius.lg, padding: Spacing[3] },
  dtVal: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  dtText: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },

  divider: { height: 1, backgroundColor: Colors.borderLight, marginVertical: Spacing[4] },
  payRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing[3] },
  payLabel: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.base, color: Colors.textSecondary },
  payVal: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  bkashTag: { backgroundColor: '#E2136E', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  bkashText: { fontFamily: Typography.Fonts.bodyBold, fontSize: 11, color: Colors.white },
  payRef: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.sm, color: Colors.textSecondary },
  totalPrice: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.xl, color: Colors.primary },

  actionRow: { flexDirection: 'row', gap: Spacing[3], marginTop: Spacing[4] },
  actionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: Spacing[3], borderRadius: BorderRadius.xl, backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.borderLight },
  actionBtnText: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.textPrimary },
  whatsappBtn: { backgroundColor: '#25D366', borderColor: '#25D366' },
  whatsappBtnText: { color: Colors.white },

  homeLink: { alignItems: 'center', paddingVertical: Spacing[4] },
  homeLinkText: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.base, color: Colors.textSecondary },
});
