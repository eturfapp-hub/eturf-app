import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Modal } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { PlayerHomeScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { SectionLabel } from '../../../components/ui/SectionLabel';
import { DataService } from '../../../services/data.service';
import type { Venue, Slot as SlotModel } from '../../../types/models';
import { useAuthStore } from '../../../store/authStore';

type Props = PlayerHomeScreenProps<'BookingCheckout'>;

const METHODS = [
  { id: 'bkash', label: 'bKash', initial: 'b', color: '#E2136E' },
  { id: 'nagad', label: 'Nagad', initial: 'N', color: '#EE7623' },
  { id: 'card',  label: 'Card',  icon: 'card-outline' as const },
];

const COUPONS: Record<string, { type: 'percent' | 'flat'; value: number; label: string }> = {
  TURF10:  { type: 'percent', value: 10,  label: '10% off booking fee' },
  FIRST50: { type: 'flat',    value: 50,  label: 'BDT 50 off' },
  EID100:  { type: 'flat',    value: 100, label: 'BDT 100 off' },
};

export default function BookingCheckoutScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const { isLoggedIn } = useAuthStore();
  const [venue, setVenue] = useState<Venue | null>(null);
  const [slot, setSlot] = useState<SlotModel | null>(null);

  useEffect(() => {
    DataService.getVenue(route.params.venueId)
      .then(({ venue: v }) => setVenue(v))
      .catch(() => {});
    DataService.getSlots(route.params.venueId, route.params.pitchId, route.params.date)
      .then((slots: SlotModel[]) => setSlot(slots.find((s) => s.slotId === route.params.slotId) ?? slots[0] ?? null))
      .catch(() => {});
  }, []);

  const [method, setMethod] = useState('bkash');
  const [payOption, setPayOption] = useState<'full' | 'advance'>('full');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCode, setAppliedCode] = useState<string | null>(null);
  const [couponError, setCouponError] = useState('');
  const [showCoupons, setShowCoupons] = useState(false);

  const fee = slot?.price ?? venue?.dayRate ?? 0;
  const serviceCharge = 100;
  const savingFor = (c: (typeof COUPONS)[string]) =>
    Math.min(c.type === 'percent' ? Math.round((fee * c.value) / 100) : c.value, fee + serviceCharge);
  const coupon = appliedCode ? COUPONS[appliedCode] : null;
  const discount = coupon ? savingFor(coupon) : 0;
  const total = fee + serviceCharge - discount;
  const advanceAmount = Math.ceil(total * 0.3);
  const payNow = payOption === 'advance' ? advanceAmount : total;
  const dueAtVenue = total - payNow;

  const applyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    if (COUPONS[code]) {
      setAppliedCode(code);
      setCouponInput('');
      setCouponError('');
    } else {
      setCouponError('Invalid coupon code. Please try again.');
    }
  };

  const applyFromSheet = (code: string) => {
    setAppliedCode(code);
    setCouponInput('');
    setCouponError('');
    setShowCoupons(false);
  };

  const fmtTime = (t?: string) => {
    if (!t) return '';
    const h = parseInt(t.split(':')[0], 10);
    return `${String(h > 12 ? h - 12 : h).padStart(2, '0')}:00 ${h >= 12 ? 'PM' : 'AM'}`;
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
          rightIcon="person-circle-outline"
        />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: Spacing[5], paddingBottom: Spacing[10] }}>
        <SectionLabel>Checkout</SectionLabel>
        <Text style={styles.h1}>Booking Details</Text>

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
              <Text style={styles.detailValue}>Fri, 12 Oct</Text>
            </View>
          </View>
          <View style={styles.detailRow}>
            <View style={styles.detailIcon}><Icon name="time-outline" size={18} color={Colors.primary} /></View>
            <View>
              <SectionLabel>Time</SectionLabel>
              <Text style={styles.detailValue}>{fmtTime(slot?.startTime ?? '20:00')} - {fmtTime(slot?.endTime ?? '21:00')}</Text>
            </View>
          </View>
        </View>

        {/* Payment option */}
        <View style={styles.sectionTitleRow}>
          <Icon name="wallet-outline" size={20} color={Colors.textPrimary} />
          <Text style={styles.sectionTitle}>Payment Option</Text>
        </View>
        <View style={{ gap: Spacing[3], marginBottom: Spacing[4] }}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => setPayOption('full')}
            style={[styles.payOption, payOption === 'full' && styles.payOptionSel]}
          >
            <View style={styles.payOptionRadio}>
              <Icon
                name={payOption === 'full' ? 'radio-button-on' : 'radio-button-off'}
                size={22}
                color={payOption === 'full' ? Colors.primary : Colors.textTertiary}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.payOptionTitle}>Full Payment</Text>
              <Text style={styles.payOptionSub}>Pay the entire amount now</Text>
            </View>
            <Text style={styles.payOptionAmount}>BDT {total.toLocaleString()}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => setPayOption('advance')}
            style={[styles.payOption, payOption === 'advance' && styles.payOptionSel]}
          >
            <View style={styles.payOptionRadio}>
              <Icon
                name={payOption === 'advance' ? 'radio-button-on' : 'radio-button-off'}
                size={22}
                color={payOption === 'advance' ? Colors.primary : Colors.textTertiary}
              />
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.payOptionTitleRow}>
                <Text style={styles.payOptionTitle}>Pay 30% Advance</Text>
                <View style={styles.payOptionBadge}>
                  <Text style={styles.payOptionBadgeText}>30%</Text>
                </View>
              </View>
              <Text style={styles.payOptionSub}>
                Pay the rest (BDT {(total - advanceAmount).toLocaleString()}) at the venue
              </Text>
            </View>
            <Text style={styles.payOptionAmount}>BDT {advanceAmount.toLocaleString()}</Text>
          </TouchableOpacity>
        </View>

        {/* Payment method */}
        <View style={styles.sectionTitleRow}>
          <Icon name="card-outline" size={20} color={Colors.textPrimary} />
          <Text style={styles.sectionTitle}>Payment Method</Text>
        </View>
        <View style={{ gap: Spacing[3] }}>
          {METHODS.map((m) => {
            const sel = method === m.id;
            return (
              <TouchableOpacity key={m.id} activeOpacity={0.85} onPress={() => setMethod(m.id)} style={[styles.method, sel && styles.methodSel]}>
                {sel && <View style={styles.methodCheck}><Icon name="checkmark-circle" size={22} color={Colors.success} /></View>}
                {m.icon ? (
                  <View style={styles.methodIconNeutral}><Icon name={m.icon} size={22} color={Colors.textPrimary} /></View>
                ) : (
                  <View style={[styles.methodCircle, { backgroundColor: m.color }]}>
                    <Text style={styles.methodInitial}>{m.initial}</Text>
                  </View>
                )}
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
              <Text style={styles.couponCode}>{appliedCode}</Text>
              <Text style={styles.couponSaving}>{coupon.label} — you save BDT {discount.toLocaleString()}</Text>
            </View>
            <TouchableOpacity
              onPress={() => setAppliedCode(null)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Icon name="close-circle" size={22} color={Colors.textTertiary} />
            </TouchableOpacity>
          </View>
        ) : (
          <>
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
                <TouchableOpacity onPress={applyCoupon} disabled={!couponInput.trim()} activeOpacity={0.7}>
                  <Text style={[styles.couponApplyText, !couponInput.trim() && styles.couponApplyDisabled]}>Apply</Text>
                </TouchableOpacity>
              }
              containerStyle={{ marginBottom: Spacing[2] }}
            />
            <TouchableOpacity style={styles.viewCouponsBtn} activeOpacity={0.7} onPress={() => setShowCoupons(true)}>
              <Icon name="ticket-outline" size={16} color={Colors.primary} />
              <Text style={styles.viewCouponsText}>View available coupons</Text>
              <Icon name="chevron-forward" size={14} color={Colors.primary} />
            </TouchableOpacity>
          </>
        )}

        {/* Price breakdown */}
        <View style={styles.sectionTitleRow}>
          <Icon name="receipt-outline" size={20} color={Colors.textPrimary} />
          <Text style={styles.sectionTitle}>Price Breakdown</Text>
        </View>
        <View style={styles.breakdown}>
          <Row label="Booking Fee (1 Hour)" value={`BDT ${fee.toLocaleString()}`} />
          <Row label="Platform Service Charge" value={`BDT ${serviceCharge}`} />
          {coupon && (
            <Row
              label={`Coupon (${appliedCode})`}
              value={`- BDT ${discount.toLocaleString()}`}
              valueColor={Colors.success}
            />
          )}
          <View style={styles.divider} />
          <View style={styles.totalRow}>
            <SectionLabel>Total</SectionLabel>
            <Text style={[styles.totalValue, payOption === 'advance' && styles.totalValueMuted]}>
              BDT {total.toLocaleString()}
            </Text>
          </View>
          {payOption === 'advance' && (
            <>
              <View style={styles.divider} />
              <Row label="Due at Venue" value={`BDT ${dueAtVenue.toLocaleString()}`} />
              <View style={styles.totalRow}>
                <SectionLabel>Payable Now (30%)</SectionLabel>
                <Text style={styles.totalValue}>BDT {payNow.toLocaleString()}</Text>
              </View>
            </>
          )}
        </View>
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + Spacing[3] }]}>
        <Button
          label={`Confirm & Pay BDT ${payNow.toLocaleString()}`}
          size="lg"
          onPress={() => navigation.navigate('BookingConfirm', { bookingId: 'BK-82910' })}
        />
      </View>

      {/* Available coupons bottom sheet */}
      <Modal
        visible={showCoupons}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCoupons(false)}
      >
        <View style={styles.sheetOverlay}>
          <TouchableOpacity style={styles.sheetBackdrop} activeOpacity={1} onPress={() => setShowCoupons(false)} />
          <View style={[styles.sheet, { paddingBottom: insets.bottom + Spacing[4] }]}>
            <View style={styles.grabber} />
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Available Coupons</Text>
              <TouchableOpacity onPress={() => setShowCoupons(false)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Icon name="close" size={22} color={Colors.textPrimary} />
              </TouchableOpacity>
            </View>
            <Text style={styles.sheetSubtitle}>Pick a coupon to apply it to this booking.</Text>
            <View style={{ gap: Spacing[3] }}>
              {Object.entries(COUPONS).map(([code, c]) => (
                <TouchableOpacity key={code} style={styles.couponTicket} activeOpacity={0.85} onPress={() => applyFromSheet(code)}>
                  <View style={styles.couponTicketIcon}>
                    <Icon name="pricetag" size={20} color={Colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.couponCode}>{code}</Text>
                    <Text style={styles.couponTicketDesc}>{c.label} · saves BDT {savingFor(c).toLocaleString()}</Text>
                  </View>
                  <View style={styles.couponUseBtn}>
                    <Text style={styles.couponUseText}>Use</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </Modal>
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
