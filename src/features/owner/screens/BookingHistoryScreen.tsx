import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, TextInput, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { OwnerScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';
import { DataService } from '../../../services/data.service';
import type { Booking } from '../../../types/models';

type Props = OwnerScreenProps<'BookingHistory'>;

const STATUS_CFG: Record<string, { bg: string; text: string; label: string }> = {
  completed: { bg: '#E8F5EE', text: '#2D9B5A', label: 'COMPLETED' },
  confirmed: { bg: '#E8F5EE', text: '#2D9B5A', label: 'CONFIRMED' },
  pending_payment: { bg: '#FFF7ED', text: '#DD6B20', label: 'PENDING' },
  cancelled: { bg: '#FFF5F5', text: '#E53E3E', label: 'CANCELLED' },
};

function fmtDate(iso: string) {
  const d = new Date(`${iso}T00:00:00`);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function fmtTime(t: string) {
  const h = parseInt(t.split(':')[0], 10);
  return `${String(h > 12 ? h - 12 : h).padStart(2, '0')}:00 ${h >= 12 ? 'PM' : 'AM'}`;
}

export default function BookingHistoryScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [receiptLoadingId, setReceiptLoadingId] = useState<string | null>(null);

  useEffect(() => {
    DataService.getOwnerBookings()
      .then(setBookings)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const q = search.trim().toLowerCase();
  const filtered = q
    ? bookings.filter((b) => (b.teamName ?? '').toLowerCase().includes(q) || (b.bookingRef ?? '').toLowerCase().includes(q))
    : bookings;

  const viewReceipt = (booking: Booking) => {
    setReceiptLoadingId(booking.bookingId);
    DataService.getBookingReceipt(booking.bookingId)
      .then((b: Booking) => Alert.alert(
        `Receipt · ${b.bookingRef ?? b.bookingId}`,
        `${b.pitchName}\n${fmtDate(b.date)}, ${fmtTime(b.startTime)} - ${fmtTime(b.endTime)}\n\nAmount: ৳${b.totalAmount.toLocaleString()}\nPayment: ${b.paymentMethod} (${b.paymentStatus})`,
      ))
      .catch(() => Alert.alert('Could not load receipt', 'Please try again.'))
      .finally(() => setReceiptLoadingId(null));
  };

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <View style={styles.headerWrap}>
          <View style={styles.headerTop}>
            <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Icon name="arrow-back" size={24} color={Colors.textPrimary} />
            </TouchableOpacity>
            <View style={styles.headerTitles}>
              <Text style={styles.archiveLabel}>ARCHIVE</Text>
              <Text style={styles.pageTitle}>Booking History</Text>
            </View>
            <View style={{ width: 24 }} />
          </View>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + Spacing[8] }}>
        {/* Search bar */}
        <View style={styles.searchWrap}>
          <View style={styles.searchBar}>
            <Icon name="search" size={18} color={Colors.textTertiary} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by name or booking ref..."
              placeholderTextColor={Colors.textTertiary}
              value={search}
              onChangeText={setSearch}
            />
          </View>
        </View>

        {loading ? (
          <LoadingSpinner message="Loading booking history..." style={{ paddingVertical: Spacing[10] }} />
        ) : filtered.length === 0 ? (
          <Text style={styles.emptyText}>No bookings found.</Text>
        ) : (
          filtered.map((b, idx) => {
            const cfg = STATUS_CFG[b.status] ?? STATUS_CFG.completed;
            const isCompleted = b.status === 'completed';
            const itemKey = b.bookingId ?? (b as any)._id ?? b.bookingRef ?? `booking-${idx}`;
            return (
              <View key={itemKey} style={styles.bookingCard}>
                {/* Top row */}
                <View style={styles.cardTop}>
                  <View style={styles.playerIcon}>
                    <Icon name="person" size={20} color={Colors.primary} />
                  </View>
                  <View style={styles.playerInfo}>
                    <Text style={styles.playerName}>{b.teamName ?? 'Player Booking'}</Text>
                    <Text style={styles.bookingId}>#{b.bookingRef ?? b.bookingId}</Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: cfg.bg }]}>
                    <Text style={[styles.statusBadgeText, { color: cfg.text }]}>{cfg.label}</Text>
                  </View>
                </View>

                <View style={styles.divider} />

                {/* Info grid */}
                <View style={styles.infoGrid}>
                  <View style={styles.infoCell}>
                    <Text style={styles.infoLabel}>DATE</Text>
                    <Text style={styles.infoValue}>{fmtDate(b.date)}</Text>
                  </View>
                  <View style={styles.infoCell}>
                    <Text style={styles.infoLabel}>TIME SLOT</Text>
                    <Text style={styles.infoValue}>{fmtTime(b.startTime)} - {fmtTime(b.endTime)}</Text>
                  </View>
                  <View style={styles.infoCell}>
                    <Text style={styles.infoLabel}>AMOUNT</Text>
                    <Text style={[styles.infoValue, { color: isCompleted ? Colors.primary : '#718096' }]}>
                      ৳{b.totalAmount.toLocaleString()}{b.status === 'cancelled' && b.paymentStatus === 'refunded' ? ' REFUNDED' : ''}
                    </Text>
                  </View>
                </View>

                {/* Cancel reason */}
                {b.status === 'cancelled' && b.cancelReason ? (
                  <View style={styles.cancelReasonBox}>
                    <Icon name="information-circle" size={14} color={Colors.textTertiary} />
                    <Text style={styles.cancelReasonText}>{b.cancelReason}</Text>
                  </View>
                ) : null}

                {/* Actions (only for completed/confirmed) */}
                {(isCompleted || b.status === 'confirmed') && (
                  <View style={styles.actionRow}>
                    <TouchableOpacity
                      style={styles.actionBtn}
                      activeOpacity={0.8}
                      onPress={() => viewReceipt(b)}
                      disabled={receiptLoadingId === b.bookingId}
                    >
                      <Icon name="receipt-outline" size={15} color={Colors.primary} />
                      <Text style={styles.actionBtnText}>{receiptLoadingId === b.bookingId ? 'Loading…' : 'View Receipt'}</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  headerWrap: { paddingHorizontal: Spacing[5], paddingBottom: Spacing[4] },
  headerTop: { flexDirection: 'row', alignItems: 'center', paddingTop: Spacing[3] },
  headerTitles: { flex: 1, alignItems: 'center' },
  archiveLabel: { fontFamily: Typography.Fonts.bodyBold, fontSize: 10, color: Colors.primary, letterSpacing: 1.4 },
  pageTitle: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.xl, color: Colors.textPrimary, letterSpacing: -0.3 },

  searchWrap: { flexDirection: 'row', alignItems: 'center', gap: Spacing[3], paddingHorizontal: Spacing[5], marginBottom: Spacing[4] },
  searchBar: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing[2], backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], paddingHorizontal: Spacing[4], height: 50, borderWidth: 1, borderColor: Colors.borderLight },
  searchInput: { flex: 1, fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.base, color: Colors.textPrimary },

  emptyText: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textTertiary, textAlign: 'center', paddingVertical: Spacing[8] },

  bookingCard: { marginHorizontal: Spacing[5], marginBottom: Spacing[4], backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], padding: Spacing[4], shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 12, elevation: 3 },
  cardTop: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing[3] },
  playerIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginRight: Spacing[3] },
  playerInfo: { flex: 1 },
  playerName: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  bookingId: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textTertiary, marginTop: 1 },
  statusBadge: { borderRadius: BorderRadius.full, paddingHorizontal: Spacing[2], paddingVertical: 3 },
  statusBadgeText: { fontFamily: Typography.Fonts.bodyBold, fontSize: 10, letterSpacing: 0.4 },

  divider: { height: 1, backgroundColor: Colors.borderLight, marginBottom: Spacing[3] },

  infoGrid: { flexDirection: 'row', gap: Spacing[3], marginBottom: Spacing[3] },
  infoCell: { flex: 1 },
  infoLabel: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: 9, color: Colors.textTertiary, letterSpacing: 0.8, marginBottom: 3 },
  infoValue: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.textPrimary },

  cancelReasonBox: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing[2], backgroundColor: '#FFF5F5', borderRadius: BorderRadius.lg, padding: Spacing[3], marginBottom: Spacing[3] },
  cancelReasonText: { flex: 1, fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: '#E53E3E', lineHeight: 18 },

  actionRow: { flexDirection: 'row', gap: Spacing[3] },
  actionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing[1], borderRadius: BorderRadius.lg, paddingVertical: Spacing[2], borderWidth: 1, borderColor: Colors.border },
  actionBtnText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.primary },
});
