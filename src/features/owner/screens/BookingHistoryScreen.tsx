import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { OwnerScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';

type Props = OwnerScreenProps<'BookingHistory'>;

const HISTORY = [
  { id: 'BK-78291', name: 'Marcus Rashford', date: 'Oct 24, 2023', time: '18:00 – 19:00', amount: '৳55.00', status: 'completed', cancelReason: '' },
  { id: 'BK-78112', name: 'Sarah Sterling',  date: 'Oct 23, 2023', time: '20:00 – 21:00', amount: '৳45.00', status: 'cancelled', cancelReason: 'Cancelled by owner due to maintenance' },
  { id: 'BK-78004', name: 'Declan Rice',     date: 'Oct 21, 2023', time: '14:00 – 16:00', amount: '৳110.00', status: 'completed', cancelReason: '' },
  { id: 'BK-77981', name: 'Jack Grealish',   date: 'Oct 20, 2023', time: '19:00 – 20:00', amount: '৳55.00', status: 'completed', cancelReason: '' },
];

const STATUS_CFG: Record<string, { bg: string; text: string; label: string }> = {
  completed: { bg: '#E8F5EE', text: '#2D9B5A', label: 'COMPLETED' },
  cancelled:  { bg: '#FFF5F5', text: '#E53E3E', label: 'CANCELLED' },
};

export default function BookingHistoryScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState('');

  const filtered = HISTORY.filter(
    (b) => b.name.toLowerCase().includes(search.toLowerCase()) || b.id.includes(search),
  );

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
              placeholder="Search by name or booking ID..."
              placeholderTextColor={Colors.textTertiary}
              value={search}
              onChangeText={setSearch}
            />
          </View>
          <TouchableOpacity style={styles.filterBtn} activeOpacity={0.8}>
            <Icon name="options-outline" size={20} color={Colors.primary} />
          </TouchableOpacity>
        </View>

        {/* Booking cards */}
        {filtered.map((b) => {
          const cfg = STATUS_CFG[b.status] ?? STATUS_CFG.completed;
          const isCompleted = b.status === 'completed';
          return (
            <View key={b.id} style={styles.bookingCard}>
              {/* Top row */}
              <View style={styles.cardTop}>
                <View style={styles.playerIcon}>
                  <Icon name="person" size={20} color={Colors.primary} />
                </View>
                <View style={styles.playerInfo}>
                  <Text style={styles.playerName}>{b.name}</Text>
                  <Text style={styles.bookingId}>#{b.id}</Text>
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
                  <Text style={styles.infoValue}>{b.date}</Text>
                </View>
                <View style={styles.infoCell}>
                  <Text style={styles.infoLabel}>TIME SLOT</Text>
                  <Text style={styles.infoValue}>{b.time}</Text>
                </View>
                <View style={styles.infoCell}>
                  <Text style={styles.infoLabel}>AMOUNT</Text>
                  <Text style={[styles.infoValue, { color: isCompleted ? Colors.primary : '#718096' }]}>
                    {b.amount}{b.status === 'cancelled' ? ' REFUNDED' : ''}
                  </Text>
                </View>
              </View>

              {/* Cancel reason */}
              {b.cancelReason ? (
                <View style={styles.cancelReasonBox}>
                  <Icon name="information-circle" size={14} color={Colors.textTertiary} />
                  <Text style={styles.cancelReasonText}>{b.cancelReason}</Text>
                </View>
              ) : null}

              {/* Actions (only for completed) */}
              {isCompleted && (
                <View style={styles.actionRow}>
                  <TouchableOpacity style={styles.actionBtn} activeOpacity={0.8}>
                    <Icon name="receipt-outline" size={15} color={Colors.primary} />
                    <Text style={styles.actionBtnText}>View Receipt</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.actionBtn, styles.actionBtnPrimary]} activeOpacity={0.8}>
                    <Icon name="refresh" size={15} color="#fff" />
                    <Text style={[styles.actionBtnText, { color: '#fff' }]}>Rebook Slot</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          );
        })}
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
  filterBtn: { width: 50, height: 50, backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.borderLight },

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
  actionBtnPrimary: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  actionBtnText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.primary },
});
