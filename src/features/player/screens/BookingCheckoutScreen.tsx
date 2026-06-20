import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { PlayerHomeScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { Button } from '../../../components/ui/Button';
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

  const fee = slot?.price ?? venue?.dayRate ?? 0;
  const serviceCharge = 100;
  const total = fee + serviceCharge;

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

        {/* Price breakdown */}
        <View style={styles.sectionTitleRow}>
          <Icon name="receipt-outline" size={20} color={Colors.textPrimary} />
          <Text style={styles.sectionTitle}>Price Breakdown</Text>
        </View>
        <View style={styles.breakdown}>
          <Row label="Booking Fee (1 Hour)" value={`BDT ${fee.toLocaleString()}`} />
          <Row label="Platform Service Charge" value={`BDT ${serviceCharge}`} />
          <View style={styles.divider} />
          <View style={styles.totalRow}>
            <SectionLabel>Total Payable</SectionLabel>
            <Text style={styles.totalValue}>BDT {total.toLocaleString()}</Text>
          </View>
        </View>
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + Spacing[3] }]}>
        <Button label="Confirm & Pay" size="lg" onPress={() => navigation.navigate('BookingConfirm', { bookingId: 'BK-82910' })} />
      </View>
    </View>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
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

  method: { flexDirection: 'column', alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.card, borderRadius: BorderRadius.xl, paddingVertical: Spacing[4], borderWidth: 1.5, borderColor: Colors.card },
  methodSel: { borderColor: Colors.primary, backgroundColor: Colors.surfaceAlt },
  methodCheck: { position: 'absolute', top: Spacing[3], right: Spacing[3] },
  methodCircle: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing[2] },
  methodIconNeutral: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.sectionBg, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing[2] },
  methodInitial: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.lg, color: Colors.white },
  methodLabel: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },

  breakdown: { backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], padding: Spacing[5] },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing[3] },
  rowLabel: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.base, color: Colors.textSecondary },
  rowValue: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  divider: { height: 1, backgroundColor: Colors.borderLight, marginVertical: Spacing[3] },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalValue: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['2xl'], color: Colors.primary },

  bottomBar: { backgroundColor: Colors.card, paddingHorizontal: Spacing[5], paddingTop: Spacing[3], shadowColor: Colors.textPrimary, shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.05, shadowRadius: 16, elevation: 8 },

  authGate: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing[8] },
  authGateLockBg: { width: 80, height: 80, borderRadius: 40, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing[5] },
  authGateTitle: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['2xl'], color: Colors.textPrimary, letterSpacing: -0.4, marginBottom: Spacing[3], textAlign: 'center' },
  authGateSub: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.base, color: Colors.textSecondary, textAlign: 'center', lineHeight: 22, marginBottom: Spacing[6] },
  authGateBtn: { width: '100%', backgroundColor: Colors.primary, borderRadius: BorderRadius['2xl'], height: 54, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing[3], shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25, shadowRadius: 12, elevation: 4 },
  authGateBtnText: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.base, color: '#fff' },
  authGateBackBtn: { paddingVertical: Spacing[3] },
  authGateBackText: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.base, color: Colors.textTertiary },
});
