import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { PlayerHomeScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { ErrorState } from '../../../components/shared/ErrorState';
import { errorMessage } from '../../../utils/errors';
import { canOfferPoints, checkoutTotal, priceAfterCoupon, type PointsPreview } from '../../../utils/checkout';
import { SectionLabel } from '../../../components/ui/SectionLabel';
import { estimateSplit, type PaymentInstructions } from '../../../utils/payment';
import { DataService } from '../../../services/data.service';
import type { Pitch, Venue, Slot as SlotModel } from '../../../types/models';
import { useAuthStore } from '../../../store/authStore';
import { usePromoStore } from '../../../store/promoStore';

type Props = PlayerHomeScreenProps<'BookingCheckout'>;

// Players pay online by bKash or Nagad and then send the transaction ID. Cash is only for walk-ins the owner enters; card waits for a payment gateway.
const METHODS = [
  { id: 'bkash' as const, label: 'bKash', initial: 'b', color: '#E2136E' },
  { id: 'nagad' as const, label: 'Nagad', initial: 'N', color: '#EE7623' },
];

type CouponResult = { code: string; title: string; discountAmount: number; finalAmount: number };

function fmtDate(iso: string) {
  const d = new Date(`${iso}T00:00:00`);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

function fmtDuration(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return [
    hours ? `${hours} hr${hours === 1 ? '' : 's'}` : '',
    remainingMinutes ? `${remainingMinutes} min` : '',
  ].filter(Boolean).join(' ');
}

export default function BookingCheckoutScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const { isLoggedIn } = useAuthStore();
  const [venue, setVenue] = useState<Venue | null>(null);
  const [pitch, setPitch] = useState<Pitch | null>(null);
  const [slot, setSlot] = useState<SlotModel | null>(null);

  const [loadError, setLoadError] = useState<string | null>(null);

  const loadDetails = () => {
    setLoadError(null);
    const fail = (e: unknown) => setLoadError(errorMessage(e, 'Could not load the booking details.'));
    DataService.getVenue(route.params.venueId)
      .then(({ venue: v, pitches }) => {
        setVenue(v);
        setPitch(pitches.find((item: Pitch) => item.pitchId === route.params.pitchId) ?? null);
      })
      .catch(fail);
    DataService.getSlots(route.params.venueId, route.params.pitchId, route.params.date)
      .then((slots: SlotModel[]) => setSlot(slots.find((s) => s.slotId === route.params.slotId) ?? slots[0] ?? null))
      .catch(fail);
  };

  useEffect(() => {
    loadDetails();
  }, []);

  const [method, setMethod] = useState<'bkash' | 'nagad'>('bkash');
  // Which methods an admin has set a receiving number for; null until loaded. None means online booking is off.
  const [payInfo, setPayInfo] = useState<PaymentInstructions | null>(null);
  const [payInfoError, setPayInfoError] = useState(false);
  const loadPayInfo = () => {
    setPayInfoError(false);
    DataService.getPaymentInstructions()
      .then((info: PaymentInstructions) => {
        setPayInfo(info);
        setMethod((cur) => (info.methods.some((m) => m.method === cur) ? cur : info.methods[0]?.method ?? cur));
      })
      .catch(() => setPayInfoError(true));
  };
  useEffect(() => { if (isLoggedIn) loadPayInfo(); }, [isLoggedIn]);
  const offered = METHODS.filter((m) => payInfo?.methods.some((o) => o.method === m.id));
  const onlineOff = payInfo !== null && offered.length === 0;
  const activePromoCode = usePromoStore((s) => s.activeCode);
  const [couponInput, setCouponInput] = useState('');
  const [coupon, setCoupon] = useState<CouponResult | null>(null);
  const [couponChecking, setCouponChecking] = useState(false);
  const [couponError, setCouponError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  // Spending points (ET-084): only offered when an admin has turned it on and it would really save something.
  const [pointsPreview, setPointsPreview] = useState<PointsPreview | null>(null);
  const [usePoints, setUsePoints] = useState(false);

  // Auto-apply active promo from session
  useEffect(() => {
    if (activePromoCode && route.params.slotId && !coupon) {
      setCouponChecking(true);
      DataService.validateCoupon(route.params.slotId, activePromoCode)
        .then((result: CouponResult) => {
          setCoupon(result);
        })
        .catch(() => {
          setCouponInput(activePromoCode);
        })
        .finally(() => setCouponChecking(false));
    }
  }, [activePromoCode, route.params.slotId]);

  const fee = slot?.price ?? venue?.dayRate ?? 0;
  const durationMinutes = slot?.durationMinutes ?? 60;
  const discount = coupon?.discountAmount ?? 0;
  const pointsOffer = canOfferPoints(pointsPreview) ? pointsPreview : null;
  const pointsDiscount = usePoints && pointsOffer ? pointsOffer.discount : 0;
  const total = checkoutTotal({ fee, couponDiscount: discount, pointsDiscount });
  const split = estimateSplit(total, venue?.paymentPolicy);

  // Ask the server what points would save on the price after the coupon; it is the same calculation the booking uses.
  useEffect(() => {
    if (!isLoggedIn || !slot) return;
    let live = true;
    DataService.getPointsRedemption(priceAfterCoupon(fee, discount))
      .then((p: PointsPreview) => { if (live) setPointsPreview(p); })
      .catch(() => { if (live) setPointsPreview(null); });
    return () => { live = false; };
  }, [isLoggedIn, slot, fee, discount]);
  useEffect(() => { if (!pointsOffer) setUsePoints(false); }, [pointsOffer]);

  const applyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    if (!code || !route.params.slotId) return;
    setCouponChecking(true);
    setCouponError('');
    DataService.validateCoupon(route.params.slotId, code)
      .then((result: CouponResult) => {
        setCoupon(result);
        setCouponInput('');
      })
      .catch((e: Error) => setCouponError(e.message || 'Invalid coupon code. Please try again.'))
      .finally(() => setCouponChecking(false));
  };

  const onConfirmAndPay = () => {
    if (!slot) return;
    setSubmitting(true);
    // Reserving the slot comes first; the payment screen then shows exactly what to send and where.
    DataService.createBooking(slot.slotId, method, coupon?.code, usePoints && !!pointsOffer)
      .then((booking: { bookingId: string }) => navigation.navigate('BookingPayment', { bookingId: booking.bookingId }))
      .catch((e) => Alert.alert('Booking failed', errorMessage(e, 'Please try again.')))
      .finally(() => setSubmitting(false));
  };

  const fmtTime = (t?: string) => {
    if (!t) return '';
    const [hourPart, minutePart = '00'] = t.split(':');
    const hour = parseInt(hourPart, 10);
    if (Number.isNaN(hour)) return t;
    const displayHour = hour % 12 || 12;
    return `${String(displayHour).padStart(2, '0')}:${minutePart.padStart(2, '0')} ${hour >= 12 ? 'PM' : 'AM'}`;
  };

  if (!isLoggedIn) {
    return (
      <View style={styles.screen}>
        <View style={{ paddingTop: insets.top }}>
          <ScreenHeader title="Checkout" onBack={() => navigation.goBack()} />
        </View>
        <View style={styles.authGate}>
          <View style={styles.authGateLockBg}>
            <Icon name="lock-closed" size={32} color={Colors.primary} />
          </View>
          <Text style={styles.authGateTitle}>Sign in to Book</Text>
          <Text style={styles.authGateSub}>Create a free account or sign in to complete your booking and pay securely.</Text>
          <TouchableOpacity
            style={styles.authGateBtn}
            activeOpacity={0.85}
            onPress={() => (navigation as any).navigate('Auth')}
          >
            <Text style={styles.authGateBtnText}>Sign In / Register</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.authGateBackBtn}>
            <Text style={styles.authGateBackText}>Back to browsing</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader
          title="Eturf"
          titleColor={Colors.primary}
          onBack={() => navigation.goBack()}
        />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: Spacing[5], paddingBottom: Spacing[10] }}>
        <SectionLabel>Checkout</SectionLabel>
        <Text style={styles.h1}>Booking Details</Text>
        {loadError ? <ErrorState message={loadError} onRetry={loadDetails} /> : null}

        {/* Venue card */}
        <View style={styles.venueCard}>
          <Icon name="football" size={120} color={Colors.primaryLight} style={styles.watermark} />
          <Text style={styles.venueName}>{venue?.name ?? ''}</Text>
          <View style={styles.locRow}>
            <Icon name="location" size={14} color={Colors.textSecondary} />
            <Text style={styles.venueAddr}>{venue?.address ?? ''}</Text>
          </View>

          <View style={styles.detailRow}>
            <View style={styles.detailIcon}><Icon name="calendar-outline" size={18} color={Colors.primary} /></View>
            <View>
              <SectionLabel>Date</SectionLabel>
              <Text style={styles.detailValue}>{fmtDate(route.params.date)}</Text>
            </View>
          </View>
          <View style={styles.detailRow}>
            <View style={styles.detailIcon}><Icon name="time-outline" size={18} color={Colors.primary} /></View>
            <View>
              <SectionLabel>Time</SectionLabel>
              <Text style={styles.detailValue}>{fmtTime(slot?.startTime ?? '20:00')} - {fmtTime(slot?.endTime ?? '21:00')}</Text>
            </View>
          </View>
          <View style={styles.detailRow}>
            <View style={styles.detailIcon}><Icon name="football-outline" size={18} color={Colors.primary} /></View>
            <View>
              <SectionLabel>Pitch</SectionLabel>
              <Text style={styles.detailValue}>{pitch?.name ?? pitch?.type ?? 'Selected pitch'}</Text>
            </View>
          </View>
          <View style={styles.detailRow}>
            <View style={styles.detailIcon}><Icon name="hourglass-outline" size={18} color={Colors.primary} /></View>
            <View>
              <SectionLabel>Duration</SectionLabel>
              <Text style={styles.detailValue}>{fmtDuration(durationMinutes)}</Text>
            </View>
          </View>
        </View>

        {/* Payment method */}
        <View style={styles.sectionTitleRow}>
          <Icon name="card-outline" size={20} color={Colors.textPrimary} />
          <Text style={styles.sectionTitle}>Payment Method</Text>
        </View>
        {onlineOff ? (
          <Text style={styles.payNotice}>Online booking is not available right now. Please try again later.</Text>
        ) : null}
        {payInfoError ? (
          <TouchableOpacity onPress={loadPayInfo} accessibilityRole="button" accessibilityLabel="Retry loading payment methods">
            <Text style={styles.payNotice}>Could not load the payment methods. Tap to retry.</Text>
          </TouchableOpacity>
        ) : null}
        <View style={{ gap: Spacing[3] }}>
          {offered.map((m) => {
            const sel = method === m.id;
            return (
              <TouchableOpacity key={m.id} activeOpacity={0.85} onPress={() => setMethod(m.id)} style={[styles.method, sel && styles.methodSel]}>
                {sel && <View style={styles.methodCheck}><Icon name="checkmark-circle" size={22} color={Colors.success} /></View>}
                <View style={[styles.methodCircle, { backgroundColor: m.color }]}>
                  <Text style={styles.methodInitial}>{m.initial}</Text>
                </View>
                <Text style={styles.methodLabel}>{m.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Coupon code */}
        <View style={styles.sectionTitleRow}>
          <Icon name="pricetag-outline" size={20} color={Colors.textPrimary} />
          <Text style={styles.sectionTitle}>Coupon Code</Text>
        </View>
        {coupon ? (
          <View style={styles.couponApplied}>
            <View style={styles.couponAppliedIcon}>
              <Icon name="pricetag" size={18} color={Colors.success} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.couponCode}>{coupon.code}</Text>
              <Text style={styles.couponSaving}>{coupon.title} — you save BDT {discount.toLocaleString()}</Text>
            </View>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Remove coupon"
              onPress={() => setCoupon(null)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Icon name="close-circle" size={22} color={Colors.textTertiary} />
            </TouchableOpacity>
          </View>
        ) : (
          <Input
            value={couponInput}
            onChangeText={(t) => { setCouponInput(t); if (couponError) setCouponError(''); }}
            placeholder="Enter coupon code"
            autoCapitalize="characters"
            autoCorrect={false}
            returnKeyType="done"
            onSubmitEditing={applyCoupon}
            error={couponError || undefined}
            leftElement={<Icon name="ticket-outline" size={20} color={Colors.textTertiary} />}
            rightElement={
              <TouchableOpacity onPress={applyCoupon} disabled={!couponInput.trim() || couponChecking} activeOpacity={0.7}>
                <Text style={[styles.couponApplyText, (!couponInput.trim() || couponChecking) && styles.couponApplyDisabled]}>
                  {couponChecking ? 'Checking…' : 'Apply'}
                </Text>
              </TouchableOpacity>
            }
            containerStyle={{ marginBottom: Spacing[2] }}
          />
        )}

        {/* Points */}
        {pointsOffer && (
          <TouchableOpacity
            style={styles.pointsRow}
            onPress={() => setUsePoints((v) => !v)}
            accessibilityRole="switch"
            accessibilityState={{ checked: usePoints }}
            accessibilityLabel={`Use ${pointsOffer.pointsUsed} points to save BDT ${pointsOffer.discount}`}
          >
            <Icon name={usePoints ? 'checkbox' : 'square-outline'} size={24} color={usePoints ? Colors.primary : Colors.textTertiary} />
            <View style={{ flex: 1 }}>
              <Text style={styles.pointsTitle}>Use {pointsOffer.pointsUsed.toLocaleString()} points</Text>
              <Text style={styles.pointsSub}>Save BDT {pointsOffer.discount.toLocaleString()} · you have {pointsOffer.availablePoints.toLocaleString()} points</Text>
            </View>
          </TouchableOpacity>
        )}

        {/* Price breakdown */}
        <View style={styles.sectionTitleRow}>
          <Icon name="receipt-outline" size={20} color={Colors.textPrimary} />
          <Text style={styles.sectionTitle}>Price Breakdown</Text>
        </View>
        <View style={styles.breakdown}>
          <Row label={`Booking Fee (${fmtDuration(durationMinutes)})`} value={`BDT ${fee.toLocaleString()}`} />
          {coupon && (
            <Row
              label={`Coupon (${coupon.code})`}
              value={`- BDT ${discount.toLocaleString()}`}
              valueColor={Colors.success}
            />
          )}
          {pointsDiscount > 0 && (
            <Row
              label={`Points (${pointsOffer!.pointsUsed})`}
              value={`- BDT ${pointsDiscount.toLocaleString()}`}
              valueColor={Colors.success}
            />
          )}
          <View style={styles.divider} />
          <View style={styles.totalRow}>
            <SectionLabel>Total</SectionLabel>
            <Text style={styles.totalValue}>BDT {total.toLocaleString()}</Text>
          </View>
          {split.cash > 0 ? (
            <>
              <View style={styles.divider} />
              <Row label="Pay online now (about)" value={`BDT ${split.online.toLocaleString()}`} />
              <Row label="Pay in cash at the ground" value={`BDT ${split.cash.toLocaleString()}`} />
              <Text style={styles.splitNote}>This ground takes part of the payment online. The exact amount is shown on the next step.</Text>
            </>
          ) : null}
        </View>
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + Spacing[3] }]}>
        <Button
          label={split.cash > 0 ? `Reserve & Pay about BDT ${split.online.toLocaleString()} Now` : `Reserve & Pay BDT ${total.toLocaleString()}`}
          size="lg"
          loading={submitting}
          disabled={!slot || payInfo === null || onlineOff}
          onPress={onConfirmAndPay}
        />
      </View>
    </View>
  );
}

function Row({ label, value, valueColor }: { label: string; value: string; valueColor?: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowValue, valueColor ? { color: valueColor } : null]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },
  h1: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['3xl'], color: Colors.textPrimary, letterSpacing: -0.8, marginTop: 2, marginBottom: Spacing[5] },

  venueCard: { backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], padding: Spacing[5], overflow: 'hidden', marginBottom: Spacing[5] },
  watermark: { position: 'absolute', top: -20, right: -20, opacity: 0.5 },
  venueName: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.xl, color: Colors.textPrimary },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4, marginBottom: Spacing[4] },
  venueAddr: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing[3], marginTop: Spacing[3] },
  detailIcon: { width: 40, height: 40, borderRadius: BorderRadius.lg, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  detailValue: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.md, color: Colors.textPrimary, marginTop: 2 },

  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2], marginTop: Spacing[2], marginBottom: Spacing[4] },
  sectionTitle: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.lg, color: Colors.textPrimary },

  payOption: { flexDirection: 'row', alignItems: 'center', gap: Spacing[3], backgroundColor: Colors.card, borderRadius: BorderRadius.xl, padding: Spacing[4], borderWidth: 1.5, borderColor: Colors.card },
  payOptionSel: { borderColor: Colors.primary, backgroundColor: Colors.surfaceAlt },
  payOptionRadio: { width: 22, height: 22, alignItems: 'center', justifyContent: 'center' },
  payOptionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2] },
  payOptionTitle: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  payOptionSub: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, marginTop: 2 },
  payOptionAmount: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.base, color: Colors.primary },
  payOptionBadge: { backgroundColor: Colors.primaryLight, borderRadius: 999, paddingHorizontal: Spacing[2], paddingVertical: 1 },
  payOptionBadgeText: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.xs, color: Colors.primary },

  method: { flexDirection: 'column', alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.card, borderRadius: BorderRadius.xl, paddingVertical: Spacing[4], borderWidth: 1.5, borderColor: Colors.card },
  methodSel: { borderColor: Colors.primary, backgroundColor: Colors.surfaceAlt },
  methodCheck: { position: 'absolute', top: Spacing[3], right: Spacing[3] },
  methodCircle: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing[2] },
  methodIconNeutral: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.sectionBg, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing[2] },
  methodInitial: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.lg, color: Colors.white },
  methodLabel: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },

  couponApplyText: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.base, color: Colors.primary },
  couponApplyDisabled: { color: Colors.textTertiary },
  viewCouponsBtn: { flexDirection: 'row', alignItems: 'center', gap: Spacing[1], alignSelf: 'flex-start', paddingVertical: Spacing[1], marginBottom: Spacing[4] },
  viewCouponsText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.primary },
  couponApplied: { flexDirection: 'row', alignItems: 'center', gap: Spacing[3], backgroundColor: Colors.successLight, borderRadius: BorderRadius.xl, borderWidth: 1.5, borderColor: Colors.success, padding: Spacing[4], marginBottom: Spacing[4] },
  couponAppliedIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.card, alignItems: 'center', justifyContent: 'center' },
  payNotice: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.sm, color: Colors.error, marginBottom: Spacing[3] },
  splitNote: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.textTertiary, marginTop: Spacing[2] },
  pointsRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing[3], minHeight: 56, marginTop: Spacing[3], padding: Spacing[3], borderRadius: BorderRadius.lg, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.borderLight },
  pointsTitle: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  pointsSub: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary },
  couponCode: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  couponSaving: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.success, marginTop: 2 },

  breakdown: { backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], padding: Spacing[5] },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing[3] },
  rowLabel: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.base, color: Colors.textSecondary },
  rowValue: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  divider: { height: 1, backgroundColor: Colors.borderLight, marginVertical: Spacing[3] },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalValue: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['2xl'], color: Colors.primary },
  totalValueMuted: { fontSize: Typography.fontSize.lg, color: Colors.textPrimary },

  bottomBar: { backgroundColor: Colors.card, paddingHorizontal: Spacing[5], paddingTop: Spacing[3], shadowColor: Colors.textPrimary, shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.05, shadowRadius: 16, elevation: 8 },

  sheetOverlay: { flex: 1, justifyContent: 'flex-end' },
  sheetBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: { backgroundColor: Colors.card, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: Spacing[5], paddingTop: Spacing[3] },
  grabber: { width: 40, height: 4, borderRadius: 2, backgroundColor: Colors.borderLight, alignSelf: 'center', marginBottom: Spacing[4] },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing[2] },
  sheetTitle: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.xl, color: Colors.textPrimary, letterSpacing: -0.3 },
  sheetSubtitle: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, marginBottom: Spacing[5], lineHeight: 20 },
  couponTicket: { flexDirection: 'row', alignItems: 'center', gap: Spacing[3], backgroundColor: Colors.pageBg, borderRadius: BorderRadius.xl, borderWidth: 1, borderColor: Colors.borderLight, padding: Spacing[4] },
  couponTicketIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  couponTicketDesc: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, marginTop: 2 },
  couponUseBtn: { backgroundColor: Colors.primary, borderRadius: 999, paddingHorizontal: Spacing[4], paddingVertical: 7 },
  couponUseText: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.white },

  authGate: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing[8] },
  authGateLockBg: { width: 80, height: 80, borderRadius: 40, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing[5] },
  authGateTitle: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['2xl'], color: Colors.textPrimary, letterSpacing: -0.4, marginBottom: Spacing[3], textAlign: 'center' },
  authGateSub: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.base, color: Colors.textSecondary, textAlign: 'center', lineHeight: 22, marginBottom: Spacing[6] },
  authGateBtn: { width: '100%', backgroundColor: Colors.primary, borderRadius: BorderRadius['2xl'], height: 54, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing[3], shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25, shadowRadius: 12, elevation: 4 },
  authGateBtnText: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.base, color: '#fff' },
  authGateBackBtn: { paddingVertical: Spacing[3] },
  authGateBackText: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.base, color: Colors.textTertiary },
});
