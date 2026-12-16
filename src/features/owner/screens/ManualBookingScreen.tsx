import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, TextInput, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { OwnerScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { DataService } from '../../../services/data.service';

type Props = OwnerScreenProps<'ManualBooking'>;
type Category  = 'walk-in' | 'maintenance';
type Payment   = 'paid' | 'unpaid';

function fmtTime(t: string) {
  const h = parseInt(t.split(':')[0], 10);
  return `${String(h > 12 ? h - 12 : h).padStart(2, '0')}:00 ${h >= 12 ? 'PM' : 'AM'}`;
}

export default function ManualBookingScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const { venueId, pitchId, slotId, pitchName, date, startTime, endTime, rate: defaultRate } = route.params;
  const slotTime = `${fmtTime(startTime)} - ${fmtTime(endTime)}`;

  const [category, setCategory]     = useState<Category>('walk-in');
  const [teamName, setTeamName]     = useState('');
  const [phone, setPhone]           = useState('');
  const [paymentStatus, setPayment] = useState<Payment>('unpaid');
  const [rate, setRate]             = useState(String(defaultRate));
  const [submitting, setSubmitting] = useState(false);

  const totalAmount = parseInt(rate || '0', 10);
  const isMaintenance = category === 'maintenance';

  const confirm = () => {
    setSubmitting(true);
    DataService.createManualBooking({
      venueId, pitchId, slotId, date, startTime, endTime,
      category,
      teamName: isMaintenance ? 'Maintenance / Private' : (teamName || 'Walk-in'),
      phone: isMaintenance ? undefined : (phone || undefined),
      paymentStatus: isMaintenance ? 'paid' : paymentStatus,
      rate: totalAmount,
    })
      .then((booking: { bookingId: string; bookingRef?: string }) =>
        navigation.navigate('ManualBookingSuccess', {
          bookingId: booking.bookingId,
          bookingRef: booking.bookingRef,
          teamName: isMaintenance ? 'Maintenance / Private' : (teamName || 'Walk-in'),
          timeSlot: slotTime,
          date,
          pitchName,
          paid: isMaintenance ? true : paymentStatus === 'paid',
        }),
      )
      .catch(() => Alert.alert('Could not create booking', 'Please try again.'))
      .finally(() => setSubmitting(false));
  };

  return (
    <View style={styles.screen}>
      {/* Custom header */}
      <View style={[styles.header, { paddingTop: insets.top + Spacing[2] }]}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Go back" onPress={() => navigation.goBack()} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Icon name="arrow-back" size={24} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>MANUAL BOOKING</Text>
        <TouchableOpacity hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Icon name="settings-outline" size={22} color={Colors.textPrimary} />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 110 }}>
        {/* Selected Slot Hero */}
        <View style={styles.slotHero}>
          <Text style={styles.slotHeroLabel}>SELECTED TIMESLOT</Text>
          <Text style={styles.slotHeroDate}>{new Date(`${date}T00:00:00`).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</Text>
          <Text style={styles.slotHeroTime}>{slotTime}</Text>
          <View style={styles.slotHeroBottom}>
            <View style={styles.availablePill}>
              <Icon name="calendar" size={12} color="#2ECC71" />
              <Text style={styles.availableText}>Available</Text>
            </View>
            <Text style={styles.slotFacility}>{pitchName} · Premium Turf</Text>
          </View>
        </View>

        {/* Booking Category */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>BOOKING CATEGORY</Text>
          <View style={styles.categoryRow}>
            <TouchableOpacity
              style={[styles.categoryCard, category === 'walk-in' && styles.categoryCardActive]}
              onPress={() => setCategory('walk-in')}
              activeOpacity={0.8}
            >
              <Icon name="person" size={22} color={category === 'walk-in' ? Colors.primary : Colors.textTertiary} />
              <Text style={[styles.categoryLabel, category === 'walk-in' && styles.categoryLabelActive]}>Walk-in Customer</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.categoryCard, category === 'maintenance' && styles.categoryCardActive]}
              onPress={() => setCategory('maintenance')}
              activeOpacity={0.8}
            >
              <Icon name="lock-closed" size={22} color={category === 'maintenance' ? Colors.primary : Colors.textTertiary} />
              <Text style={[styles.categoryLabel, category === 'maintenance' && styles.categoryLabelActive]}>Maintenance / Private</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Maintenance note */}
        {isMaintenance && (
          <View style={styles.section}>
            <View style={styles.maintenanceNote}>
              <Icon name="information-circle" size={20} color={Colors.primary} />
              <Text style={styles.maintenanceNoteText}>
                This slot will be blocked for maintenance or private use. No client details or payment needed.
              </Text>
            </View>
          </View>
        )}

        {/* Client Details */}
        {!isMaintenance && (
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>CLIENT DETAILS</Text>
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Player / Team Name</Text>
            <View style={styles.fieldBox}>
              <TextInput accessibilityLabel="Player or team name"
                style={[styles.fieldInput, { flex: 1 }]}
                value={teamName}
                onChangeText={setTeamName}
                placeholder="Enter player or team name"
                placeholderTextColor={Colors.textTertiary}
              />
            </View>
          </View>
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Phone Number</Text>
            <View style={styles.fieldBox}>
              <View style={styles.phonePrefix}>
                <Text style={styles.phonePrefixText}>+880</Text>
              </View>
              <TextInput accessibilityLabel="Phone number"
                style={[styles.fieldInput, { flex: 1 }]}
                value={phone}
                onChangeText={setPhone}
                placeholder="1X-XXXX-XXXX"
                placeholderTextColor={Colors.textTertiary}
                keyboardType="phone-pad"
              />
            </View>
          </View>
        </View>
        )}

        {/* Payment Status */}
        {!isMaintenance && (
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>PAYMENT STATUS</Text>
          <View style={styles.paymentRow}>
            <TouchableOpacity
              style={[styles.payBtn, paymentStatus === 'unpaid' && styles.payBtnActive]}
              onPress={() => setPayment('unpaid')}
              activeOpacity={0.8}
            >
              <Text style={[styles.payBtnText, paymentStatus === 'unpaid' && styles.payBtnTextActive]}>Unpaid</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.payBtn, paymentStatus === 'paid' && styles.payBtnActive]}
              onPress={() => setPayment('paid')}
              activeOpacity={0.8}
            >
              <Text style={[styles.payBtnText, paymentStatus === 'paid' && styles.payBtnTextActive]}>Paid</Text>
            </TouchableOpacity>
          </View>
        </View>
        )}

        {/* Pricing Summary */}
        {!isMaintenance && (
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>PRICING SUMMARY</Text>
          <View style={styles.pricingCard}>
            <View style={styles.priceRow}>
              <Text style={styles.priceKey}>Slot Rate</Text>
              <View style={styles.rateInputBox}>
                <Text style={styles.ratePrefix}>৳</Text>
                <TextInput accessibilityLabel="Slot rate (৳)"
                  style={styles.rateInput}
                  value={rate}
                  onChangeText={setRate}
                  keyboardType="numeric"
                />
              </View>
            </View>
            <View style={styles.priceRow}>
              <Text style={styles.priceKey}>Taxes & Fees</Text>
              <Text style={styles.priceVal}>৳0.00</Text>
            </View>
            <View style={styles.priceDivider} />
            <View style={styles.priceRow}>
              <Text style={styles.totalKey}>Total Amount</Text>
              <Text style={styles.totalVal}>৳{totalAmount.toLocaleString()}.00</Text>
            </View>
          </View>
        </View>
        )}
      </ScrollView>

      {/* Footer actions */}
      <View style={[styles.footer, { paddingBottom: insets.bottom || Spacing[2] }]}>
        <TouchableOpacity style={styles.cancelBtn} onPress={() => navigation.goBack()} activeOpacity={0.8}>
          <Text style={styles.cancelBtnText}>Cancel</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.confirmBtn, submitting && { opacity: 0.6 }]}
          activeOpacity={0.85}
          onPress={confirm}
          disabled={submitting}
        >
          <Text style={styles.confirmBtnText}>
            {submitting ? 'Saving…' : isMaintenance ? 'Block Slot →' : 'Confirm Booking →'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing[5], paddingBottom: Spacing[3], backgroundColor: Colors.card, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  headerTitle: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.textPrimary, letterSpacing: 1.4 },

  slotHero: { margin: Spacing[5], backgroundColor: '#1B5E20', borderRadius: BorderRadius['2xl'], padding: Spacing[5] },
  slotHeroLabel: { fontFamily: Typography.Fonts.bodyBold, fontSize: 10, color: 'rgba(255,255,255,0.65)', letterSpacing: 1.4, marginBottom: Spacing[2] },
  slotHeroDate: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['2xl'], color: '#fff', letterSpacing: -0.4, marginBottom: Spacing[1] },
  slotHeroTime: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.base, color: 'rgba(255,255,255,0.85)', marginBottom: Spacing[4] },
  slotHeroBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  availablePill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(46,204,113,0.2)', borderRadius: BorderRadius.full, paddingHorizontal: Spacing[3], paddingVertical: 3 },
  availableText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.xs, color: '#2ECC71' },
  slotFacility: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: 'rgba(255,255,255,0.7)' },

  section: { paddingHorizontal: Spacing[5], marginBottom: Spacing[4] },
  sectionLabel: { fontFamily: Typography.Fonts.bodyBold, fontSize: 10, color: Colors.textTertiary, letterSpacing: 1.4, marginBottom: Spacing[3] },

  categoryRow: { flexDirection: 'row', gap: Spacing[3] },
  categoryCard: { flex: 1, backgroundColor: Colors.card, borderRadius: BorderRadius.xl, padding: Spacing[4], alignItems: 'center', gap: Spacing[2], borderWidth: 1.5, borderColor: Colors.borderLight },
  categoryCardActive: { borderColor: Colors.primary, backgroundColor: Colors.primaryLight },
  categoryLabel: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, textAlign: 'center' },
  categoryLabelActive: { color: Colors.primary, fontFamily: Typography.Fonts.bodySemiBold },

  maintenanceNote: { flexDirection: 'row', alignItems: 'center', gap: Spacing[3], backgroundColor: Colors.primaryLight, borderRadius: BorderRadius.xl, padding: Spacing[4], borderWidth: 1, borderColor: Colors.primary },
  maintenanceNoteText: { flex: 1, fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, lineHeight: 20 },

  field: { marginBottom: Spacing[3] },
  fieldLabel: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, marginBottom: Spacing[2] },
  fieldBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.card, borderRadius: BorderRadius.xl, borderWidth: 1, borderColor: Colors.borderLight, paddingHorizontal: Spacing[4], height: 52 },
  fieldInput: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  phonePrefix: { paddingRight: Spacing[3], borderRightWidth: 1, borderRightColor: Colors.borderLight, marginRight: Spacing[3] },
  phonePrefixText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },

  paymentRow: { flexDirection: 'row', gap: Spacing[3] },
  payBtn: { flex: 1, backgroundColor: Colors.card, borderRadius: BorderRadius.xl, height: 46, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: Colors.borderLight },
  payBtnActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  payBtnText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textSecondary },
  payBtnTextActive: { color: '#fff' },

  pricingCard: { backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], padding: Spacing[4], borderWidth: 1, borderColor: Colors.borderLight },
  priceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: Spacing[2] },
  priceKey: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.base, color: Colors.textSecondary },
  priceVal: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  rateInputBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.pageBg, borderRadius: BorderRadius.lg, paddingHorizontal: Spacing[3], paddingVertical: Spacing[1], borderWidth: 1, borderColor: Colors.borderLight },
  ratePrefix: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textSecondary, marginRight: 4 },
  rateInput: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary, minWidth: 60 },
  priceDivider: { height: 1, backgroundColor: Colors.borderLight, marginVertical: Spacing[2] },
  totalKey: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  totalVal: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.xl, color: Colors.primary, letterSpacing: -0.3 },

  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: Colors.card, borderTopWidth: 1, borderTopColor: Colors.borderLight, flexDirection: 'row', gap: Spacing[3], paddingHorizontal: Spacing[5], paddingTop: Spacing[4] },
  cancelBtn: { flex: 1, backgroundColor: Colors.pageBg, borderRadius: BorderRadius['2xl'], height: 54, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.border },
  cancelBtnText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textSecondary },
  confirmBtn: { flex: 2, backgroundColor: Colors.primary, borderRadius: BorderRadius['2xl'], height: 54, alignItems: 'center', justifyContent: 'center', shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25, shadowRadius: 12, elevation: 4 },
  confirmBtnText: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.base, color: '#fff' },
});
