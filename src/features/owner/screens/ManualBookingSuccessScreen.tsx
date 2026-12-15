import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { OwnerScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { DataService } from '../../../services/data.service';

type Props = OwnerScreenProps<'ManualBookingSuccess'>;

const ACTIONS = [
  { icon: 'chatbubble-outline',  label: 'Message Player',   sub: 'Send booking confirmation via notification' },
  { icon: 'receipt-outline',     label: 'Print Receipt',    sub: 'Print or save as PDF' },
  { icon: 'share-social-outline',label: 'Share via WhatsApp', sub: 'Send details to player' },
] as const;

export default function ManualBookingSuccessScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const { bookingId, teamName, timeSlot, date, pitchName, paid } = route.params;
  const [notifying, setNotifying] = useState(false);

  const runAction = (label: string) => {
    if (label !== 'Message Player') return; // Print/Share aren't wired yet — no fabricated action.
    setNotifying(true);
    DataService.notifyPlayer(bookingId, { title: 'Booking Confirmed', message: `Your booking at ${pitchName} for ${timeSlot} is confirmed.` })
      .then(() => Alert.alert('Notified', 'The player has been notified.'))
      .catch(() => Alert.alert('Could not notify', 'Please try again.'))
      .finally(() => setNotifying(false));
  };

  return (
    <View style={styles.screen}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + Spacing[2] }]}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Close" onPress={() => navigation.popToTop()} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Icon name="close" size={24} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>MANUAL BOOKING</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 110 }}>
        {/* Success icon */}
        <View style={styles.iconSection}>
          <View style={styles.checkCircle}>
            <Icon name="checkmark" size={52} color="#fff" />
          </View>
          <View style={styles.confirmedPill}>
            <Text style={styles.confirmedText}>CONFIRMED</Text>
          </View>
        </View>

        <Text style={styles.successTitle}>Booking Successful!</Text>
        <Text style={styles.successSub}>
          The slot has been reserved.{route.params.bookingRef ? ` Ref: ${route.params.bookingRef}` : ''}
        </Text>

        {/* Booking Summary */}
        <View style={styles.summaryCard}>
          {/* Player identity row */}
          <View style={styles.summaryTop}>
            <View>
              <Text style={styles.identityLabel}>PLAYER IDENTITY</Text>
              <Text style={styles.playerName}>{teamName || 'Walk-in Customer'}</Text>
            </View>
            <View style={styles.paidPill}>
              <Icon name="checkmark-circle" size={13} color={Colors.primary} />
              <Text style={styles.paidText}>{paid ? 'PAID' : 'UNPAID'}</Text>
            </View>
          </View>

          <View style={styles.summaryDivider} />

          {/* Grid */}
          <View style={styles.infoGrid}>
            <View style={styles.infoCell}>
              <Text style={styles.infoLabel}>TIME SLOT</Text>
              <View style={styles.infoValueRow}>
                <Icon name="time-outline" size={14} color={Colors.primary} />
                <Text style={styles.infoValue}>{timeSlot}</Text>
              </View>
            </View>
            <View style={styles.infoCell}>
              <Text style={styles.infoLabel}>DATE</Text>
              <View style={styles.infoValueRow}>
                <Icon name="calendar-outline" size={14} color={Colors.primary} />
                <Text style={styles.infoValue}>{new Date(`${date}T00:00:00`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</Text>
              </View>
            </View>
          </View>

          <View style={styles.facilityRow}>
            <Text style={styles.infoLabel}>SELECTED FACILITY</Text>
            <View style={styles.infoValueRow}>
              <Icon name="football" size={14} color={Colors.primary} />
              <Text style={styles.infoValue}>{pitchName}</Text>
            </View>
          </View>
        </View>

        {/* Action buttons */}
        {ACTIONS.map((action, i) => (
          <TouchableOpacity
            key={i}
            style={[styles.actionRow, action.label === 'Message Player' && notifying && { opacity: 0.6 }]}
            activeOpacity={0.8}
            onPress={() => runAction(action.label)}
            disabled={action.label === 'Message Player' && notifying}
          >
            <View style={styles.actionIcon}>
              <Icon name={action.icon as any} size={20} color={Colors.textSecondary} />
            </View>
            <View style={styles.actionInfo}>
              <Text style={styles.actionLabel}>{action.label}</Text>
              <Text style={styles.actionSub}>{action.sub}</Text>
            </View>
            <Icon name="chevron-forward" size={18} color={Colors.textTertiary} />
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Footer: Back to Dashboard */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing[4] }]}>
        <TouchableOpacity style={styles.dashBtn} onPress={() => navigation.popToTop()} activeOpacity={0.85}>
          <Icon name="grid-outline" size={18} color="#fff" />
          <Text style={styles.dashBtnText}>Back to Dashboard</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing[5], paddingBottom: Spacing[3], backgroundColor: Colors.card, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  headerTitle: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.textPrimary, letterSpacing: 1.4 },

  iconSection: { alignItems: 'center', marginTop: Spacing[8], marginBottom: Spacing[4], position: 'relative' },
  checkCircle: { width: 120, height: 120, borderRadius: 60, backgroundColor: '#1B5E20', alignItems: 'center', justifyContent: 'center', shadowColor: '#1B5E20', shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.35, shadowRadius: 24, elevation: 12 },
  confirmedPill: { position: 'absolute', top: 0, right: 80, backgroundColor: Colors.primaryLight, borderRadius: BorderRadius.full, paddingHorizontal: Spacing[3], paddingVertical: 3, borderWidth: 1.5, borderColor: Colors.primary },
  confirmedText: { fontFamily: Typography.Fonts.bodyBold, fontSize: 9, color: Colors.primary, letterSpacing: 0.8 },

  successTitle: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['2xl'], color: Colors.primary, textAlign: 'center', letterSpacing: -0.4, marginBottom: Spacing[2] },
  successSub: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.base, color: Colors.textSecondary, textAlign: 'center', paddingHorizontal: Spacing[8], lineHeight: 22, marginBottom: Spacing[5] },

  summaryCard: { marginHorizontal: Spacing[5], marginBottom: Spacing[4], backgroundColor: Colors.card, borderRadius: BorderRadius['3xl'], padding: Spacing[5], shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 16, elevation: 4 },
  summaryTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: Spacing[4] },
  identityLabel: { fontFamily: Typography.Fonts.bodyBold, fontSize: 9, color: Colors.textTertiary, letterSpacing: 0.8, marginBottom: 4 },
  playerName: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.xl, color: Colors.textPrimary, letterSpacing: -0.3 },
  paidPill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Colors.primaryLight, borderRadius: BorderRadius.full, paddingHorizontal: Spacing[3], paddingVertical: 3 },
  paidText: { fontFamily: Typography.Fonts.bodyBold, fontSize: 10, color: Colors.primary, letterSpacing: 0.5 },
  summaryDivider: { height: 1, backgroundColor: Colors.borderLight, marginBottom: Spacing[4] },
  infoGrid: { flexDirection: 'row', gap: Spacing[4], marginBottom: Spacing[4] },
  infoCell: { flex: 1 },
  facilityRow: {},
  infoLabel: { fontFamily: Typography.Fonts.bodyBold, fontSize: 9, color: Colors.textTertiary, letterSpacing: 0.8, marginBottom: 5 },
  infoValueRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing[1] },
  infoValue: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.textPrimary },

  actionRow: { flexDirection: 'row', alignItems: 'center', marginHorizontal: Spacing[5], marginBottom: Spacing[3], backgroundColor: Colors.card, borderRadius: BorderRadius.xl, padding: Spacing[4], shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 8, elevation: 1 },
  actionIcon: { width: 44, height: 44, borderRadius: BorderRadius.xl, backgroundColor: Colors.pageBg, alignItems: 'center', justifyContent: 'center', marginRight: Spacing[3] },
  actionInfo: { flex: 1 },
  actionLabel: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary, marginBottom: 2 },
  actionSub: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary },

  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: Colors.card, borderTopWidth: 1, borderTopColor: Colors.borderLight, paddingHorizontal: Spacing[5], paddingTop: Spacing[4] },
  dashBtn: { backgroundColor: Colors.primary, borderRadius: BorderRadius['2xl'], height: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing[2], shadowColor: Colors.primary, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 16, elevation: 6 },
  dashBtnText: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.base, color: '#fff' },
});
