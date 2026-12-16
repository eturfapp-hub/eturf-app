import React, { useCallback, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, RefreshControl } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import * as Clipboard from 'expo-clipboard';
import type { PlayerHomeScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';
import { ErrorState } from '../../../components/shared/ErrorState';
import { errorMessage } from '../../../utils/errors';
import { DataService } from '../../../services/data.service';
import {
  cashAtVenue, holdUntil, isValidTrxId, normalizeTrxId, onlineAmount, paymentPhase,
  type PaymentInstructions,
} from '../../../utils/payment';
import type { Booking } from '../../../types/models';

type Props = PlayerHomeScreenProps<'BookingPayment'>;

const METHOD_LABEL: Record<string, string> = { bkash: 'bKash', nagad: 'Nagad' };

function fmtDate(iso: string) {
  const d = new Date(`${iso}T00:00:00`);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

function fmtTime(t?: string) {
  if (!t) return '';
  const [h, m = '00'] = t.split(':');
  const hour = parseInt(h, 10);
  if (Number.isNaN(hour)) return t;
  return `${String(hour % 12 || 12).padStart(2, '0')}:${m.padStart(2, '0')} ${hour >= 12 ? 'PM' : 'AM'}`;
}

/**
 * Pay for a reserved slot (D-22). The player sends the deposit by bKash or Nagad and gives us the transaction ID;
 * an admin checks it against the money received and then the booking is confirmed. Nothing here confirms a booking.
 */
export default function BookingPaymentScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const { bookingId } = route.params;
  const [booking, setBooking] = useState<Booking | null>(null);
  const [info, setInfo] = useState<PaymentInstructions | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [trx, setTrx] = useState('');
  const [trxError, setTrxError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);

  const load = useCallback(() => {
    setLoadError(null);
    return Promise.all([DataService.getBooking(bookingId), DataService.getPaymentInstructions()])
      .then(([b, i]) => { setBooking(b); setInfo(i); })
      .catch((e) => setLoadError(errorMessage(e, 'Could not load this booking.')))
      .finally(() => setRefreshing(false));
  }, [bookingId]);
  // Reload whenever the screen comes into view, so a confirmation or rejection shows up without restarting the app.
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const goToBookings = () => (navigation as any).getParent()?.navigate('BookingsTab');

  const submit = () => {
    if (!booking) return;
    const id = normalizeTrxId(trx);
    if (!isValidTrxId(id)) {
      setTrxError('Enter the transaction ID from your bKash or Nagad message (6 to 20 letters and numbers).');
      return;
    }
    setTrxError('');
    setSubmitting(true);
    DataService.payBooking(booking.bookingId, id)
      .then((b) => setBooking(b))
      .catch((e) => setTrxError(errorMessage(e, 'Could not send your payment. Please try again.')))
      .finally(() => setSubmitting(false));
  };

  const copyNumber = async (number: string) => {
    await Clipboard.setStringAsync(number);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const header = (
    <View style={{ paddingTop: insets.top }}>
      <ScreenHeader title="Payment" onBack={() => navigation.goBack()} />
    </View>
  );

  if (!booking || !info) {
    return (
      <View style={styles.screen}>
        {header}
        {loadError ? <ErrorState message={loadError} onRetry={() => { setLoadError(null); load(); }} /> : <LoadingSpinner message="Loading payment details..." style={{ paddingVertical: Spacing[12] }} />}
      </View>
    );
  }

  const phase = paymentPhase(booking);
  const online = onlineAmount(booking);
  const cash = cashAtVenue(booking);
  const methodLabel = METHOD_LABEL[booking.paymentMethod] ?? booking.paymentMethod;
  const target = info.methods.find((m) => m.method === booking.paymentMethod);
  const until = holdUntil(booking.paymentExpiry);

  const summary = (
    <View style={styles.card}>
      <Text style={styles.venue}>{booking.venueName}</Text>
      <Text style={styles.meta}>{fmtDate(booking.date)} · {fmtTime(booking.startTime)} - {fmtTime(booking.endTime)}</Text>
      <Text style={styles.meta}>{booking.pitchName}</Text>
    </View>
  );

  const cashLine = cash > 0 ? (
    <View style={styles.cashBox}>
      <Icon name="cash-outline" size={20} color={Colors.primary} />
      <Text style={styles.cashText}>Then pay BDT {cash.toLocaleString()} in cash at the ground.</Text>
    </View>
  ) : null;

  // ── Confirmed ──────────────────────────────────────────────────────────────────────
  if (phase === 'done') {
    return (
      <View style={styles.screen}>
        {header}
        <ScrollView contentContainerStyle={styles.body}>
          <View style={styles.statusBox}>
            <Icon name="checkmark-circle" size={44} color={Colors.success} />
            <Text style={styles.statusTitle}>Booking confirmed</Text>
            <Text style={styles.statusSub}>We received your payment of BDT {online.toLocaleString()}.</Text>
          </View>
          {summary}
          {cashLine}
          <Button label="View My Bookings" size="lg" onPress={goToBookings} style={{ marginTop: Spacing[5] }} />
        </ScrollView>
      </View>
    );
  }

  // ── Released or cancelled ──────────────────────────────────────────────────────────
  if (phase === 'closed') {
    return (
      <View style={styles.screen}>
        {header}
        <ScrollView contentContainerStyle={styles.body}>
          <View style={styles.statusBox}>
            <Icon name="close-circle" size={44} color={Colors.error} />
            <Text style={styles.statusTitle}>This reservation is closed</Text>
            <Text style={styles.statusSub}>
              The slot was released. If you already sent money, contact support with your transaction ID and we will sort it out.
            </Text>
          </View>
          {summary}
          <Button label="Back to My Bookings" size="lg" onPress={goToBookings} style={{ marginTop: Spacing[5] }} />
        </ScrollView>
      </View>
    );
  }

  // ── Waiting for an admin to check the transaction ID ───────────────────────────────
  if (phase === 'review') {
    return (
      <View style={styles.screen}>
        {header}
        <ScrollView
          contentContainerStyle={styles.body}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
        >
          <View style={styles.statusBox}>
            <Icon name="hourglass-outline" size={44} color={Colors.primary} />
            <Text style={styles.statusTitle}>Payment submitted</Text>
            <Text style={styles.statusSub}>
              We are checking transaction ID {booking.trxId ?? ''} against the money we received. Your slot is held and you will be
              notified as soon as your booking is confirmed (within {info.reviewHours} hours at most).
            </Text>
          </View>
          {summary}
          <View style={styles.card}>
            <Text style={styles.label}>Amount sent</Text>
            <Text style={styles.amount}>BDT {online.toLocaleString()} via {methodLabel}</Text>
          </View>
          {cashLine}
          <Button label="Check Status" variant="secondary" size="lg" onPress={() => { setRefreshing(true); load(); }} style={{ marginTop: Spacing[5] }} />
          <TouchableOpacity onPress={goToBookings} style={styles.link} accessibilityRole="button">
            <Text style={styles.linkText}>Back to My Bookings</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }

  // ── Pay (or pay again after a rejected ID) ─────────────────────────────────────────
  return (
    <View style={styles.screen}>
      {header}
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        {phase === 'retry' ? (
          <View style={styles.warnBox}>
            <Icon name="alert-circle" size={20} color={Colors.error} />
            <Text style={styles.warnText}>We could not verify your last transaction ID: {booking.paymentNote}</Text>
          </View>
        ) : null}

        {summary}

        <View style={styles.card}>
          <Text style={styles.label}>Send exactly</Text>
          <Text style={styles.amount}>BDT {online.toLocaleString()}</Text>
          <Text style={styles.meta}>
            {cash > 0 ? 'This is the part you pay online now.' : 'This is the full price of your booking.'}
          </Text>
        </View>
        {cashLine}

        <View style={styles.card}>
          <Text style={styles.stepsTitle}>How to pay with {methodLabel}</Text>
          {target ? (
            <>
              <Text style={styles.step}>1.  Open the {methodLabel} app and choose Send Money.</Text>
              <Text style={styles.step}>2.  Send BDT {online.toLocaleString()} to this number:</Text>
              <View style={styles.numberRow}>
                <Text style={styles.number} selectable>{target.number}</Text>
                <TouchableOpacity
                  onPress={() => copyNumber(target.number)}
                  accessibilityRole="button"
                  accessibilityLabel={`Copy the ${methodLabel} number`}
                  style={styles.copyBtn}
                >
                  <Icon name={copied ? 'checkmark' : 'copy-outline'} size={18} color={Colors.primary} />
                  <Text style={styles.copyText}>{copied ? 'Copied' : 'Copy'}</Text>
                </TouchableOpacity>
              </View>
              <Text style={styles.step}>3.  Copy the Transaction ID from the confirmation message and enter it below.</Text>
              {info.instructions ? <Text style={styles.note}>{info.instructions}</Text> : null}
            </>
          ) : (
            <Text style={styles.warnText}>
              {methodLabel} payments are not available right now. Please contact support, and do not send any money.
            </Text>
          )}
        </View>

        {until ? <Text style={styles.hold}>Your slot is held until {until}. After that it is released.</Text> : null}

        {target ? (
          <>
            <Input
              label="Transaction ID"
              value={trx}
              onChangeText={(v) => { setTrx(v); if (trxError) setTrxError(''); }}
              placeholder="e.g. 8N7A6D5EE7"
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={20}
              returnKeyType="done"
              onSubmitEditing={submit}
              error={trxError || undefined}
              containerStyle={{ marginTop: Spacing[4] }}
            />
            <Button label="I Have Paid" size="lg" loading={submitting} disabled={!isValidTrxId(trx)} onPress={submit} style={{ marginTop: Spacing[3] }} />
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },
  body: { padding: Spacing[5], paddingBottom: Spacing[10] },
  card: { backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], padding: Spacing[5], marginBottom: Spacing[4] },
  venue: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.lg, color: Colors.textPrimary },
  meta: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, marginTop: 2 },
  label: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.xs, color: Colors.textTertiary, textTransform: 'uppercase', letterSpacing: 0.6 },
  amount: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['2xl'], color: Colors.primary, marginTop: 2 },
  cashBox: { flexDirection: 'row', alignItems: 'center', gap: Spacing[3], backgroundColor: Colors.primaryLight, borderRadius: BorderRadius.lg, padding: Spacing[4], marginBottom: Spacing[4] },
  cashText: { flex: 1, fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.sm, color: Colors.textPrimary },
  stepsTitle: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary, marginBottom: Spacing[3] },
  step: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, lineHeight: 21, marginTop: Spacing[2] },
  numberRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, padding: Spacing[3], marginTop: Spacing[2] },
  number: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.xl, color: Colors.textPrimary, letterSpacing: 1 },
  copyBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, paddingHorizontal: Spacing[3] },
  copyText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.primary },
  note: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textTertiary, marginTop: Spacing[3] },
  hold: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, textAlign: 'center' },
  warnBox: { flexDirection: 'row', gap: Spacing[3], alignItems: 'flex-start', backgroundColor: '#FDECEC', borderRadius: BorderRadius.lg, padding: Spacing[4], marginBottom: Spacing[4] },
  warnText: { flex: 1, fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.sm, color: Colors.error },
  statusBox: { alignItems: 'center', gap: Spacing[2], paddingVertical: Spacing[6] },
  statusTitle: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.xl, color: Colors.textPrimary },
  statusSub: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, textAlign: 'center', lineHeight: 21, paddingHorizontal: Spacing[3] },
  link: { alignItems: 'center', minHeight: 44, justifyContent: 'center', marginTop: Spacing[3] },
  linkText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.primary },
});
