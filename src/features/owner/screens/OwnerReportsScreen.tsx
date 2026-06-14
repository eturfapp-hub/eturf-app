import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';

const BAR_DATA = [
  { day: 'Mon', val: 140 },
  { day: 'Tue', val: 110 },
  { day: 'Wed', val: 180 },
  { day: 'Thu', val: 220 },
  { day: 'Fri', val: 160 },
  { day: 'Sat', val: 250 },
  { day: 'Sun', val: 190 },
];

const MAX_BAR = 250;
const BAR_CONTAINER_H = 160;

const TRANSACTIONS = [
  { id: '#TXN-8821', venue: 'Arena North', time: 'Today, 02:30 PM', amount: '+৳2,500', status: 'PAID', paid: true },
  { id: '#TXN-8819', venue: 'Elite Futsal', time: 'Today, 11:00 AM', amount: '+৳1,800', status: 'PAID', paid: true },
  { id: '#TXN-8815', venue: 'Arena North',  time: 'Yesterday',       amount: '৳2,500',  status: 'PENDING', paid: false },
  { id: '#TXN-8812', venue: 'Main Pitch',   time: '2 days ago',      amount: '+৳3,200', status: 'PAID', paid: true },
];

export default function OwnerReportsScreen() {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.screen}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: insets.top + Spacing[3], paddingBottom: insets.bottom + Spacing[8] }}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.menuBtn} activeOpacity={0.7}>
            <Icon name="menu" size={24} color={Colors.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Reports</Text>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>R</Text>
          </View>
        </View>

        {/* Summary cards */}
        <View style={styles.summaryRow}>
          <View style={[styles.summaryCard, { flex: 1 }]}>
            <View style={styles.summaryChip}>
              <Text style={styles.summaryChipText}>TOTAL REVENUE</Text>
            </View>
            <Text style={styles.summaryNum}>৳1,45,000</Text>
            <View style={styles.trendRow}>
              <Icon name="trending-up" size={14} color="#2D9B5A" />
              <Text style={styles.trendText}>+12%</Text>
            </View>
            <Text style={styles.summaryCompare}>vs last month (৳1,29,500)</Text>
          </View>
          <View style={[styles.summaryCard, { flex: 1 }]}>
            <View style={styles.summaryChip}>
              <Text style={styles.summaryChipText}>TOTAL BOOKINGS</Text>
            </View>
            <Text style={styles.summaryNum}>142</Text>
            <View style={styles.trendRow}>
              <Icon name="trending-up" size={14} color="#2D9B5A" />
              <Text style={styles.trendText}>+8%</Text>
            </View>
            <Text style={styles.summaryCompare}>Total slots occupied</Text>
          </View>
        </View>

        {/* Weekly Performance */}
        <View style={styles.chartCard}>
          <View style={styles.chartHeader}>
            <Text style={styles.chartTitle}>Weekly Performance</Text>
            <TouchableOpacity style={styles.periodBtn} activeOpacity={0.8}>
              <Text style={styles.periodText}>Last 7 Days</Text>
              <Icon name="chevron-down" size={14} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Bar chart */}
          <View style={styles.chartArea}>
            {BAR_DATA.map((item, i) => {
              const barHeight = Math.max(8, (item.val / MAX_BAR) * BAR_CONTAINER_H);
              const isMax = item.val === MAX_BAR;
              return (
                <View key={item.day} style={styles.barCol}>
                  <View style={[styles.barTrack, { height: BAR_CONTAINER_H }]}>
                    <View style={[styles.bar, { height: barHeight, backgroundColor: isMax ? Colors.primary : Colors.primaryLight }]} />
                  </View>
                  <Text style={styles.barLabel}>{item.day}</Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Top Grounds */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Top Grounds</Text>
        </View>
        <View style={styles.topGroundCard}>
          <View style={styles.groundIcon}>
            <Icon name="football" size={20} color={Colors.primary} />
          </View>
          <View style={styles.groundInfo}>
            <Text style={styles.groundName}>Arena North - Main Pitch</Text>
            <Text style={styles.groundSub}>48 Bookings this month</Text>
          </View>
          <Text style={styles.groundRevenue}>৳68,000</Text>
        </View>
        <View style={styles.topGroundCard}>
          <View style={styles.groundIcon}>
            <Icon name="football" size={20} color={Colors.primary} />
          </View>
          <View style={styles.groundInfo}>
            <Text style={styles.groundName}>Elite Futsal Court</Text>
            <Text style={styles.groundSub}>36 Bookings this month</Text>
          </View>
          <Text style={styles.groundRevenue}>৳52,000</Text>
        </View>

        {/* Transactions */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Transactions</Text>
          <TouchableOpacity activeOpacity={0.7}>
            <Text style={styles.viewAll}>VIEW ALL</Text>
          </TouchableOpacity>
        </View>

        {TRANSACTIONS.map((txn) => (
          <View key={txn.id} style={styles.txnCard}>
            <View style={[styles.txnIconBox, { backgroundColor: txn.paid ? Colors.primaryLight : '#FFF7ED' }]}>
              <Icon name={txn.paid ? 'checkmark-circle' : 'time'} size={18} color={txn.paid ? Colors.primary : '#DD6B20'} />
            </View>
            <View style={styles.txnInfo}>
              <Text style={styles.txnId}>{txn.id}</Text>
              <Text style={styles.txnVenueTime}>{txn.venue} · {txn.time}</Text>
            </View>
            <View style={styles.txnRight}>
              <Text style={[styles.txnAmount, { color: txn.paid ? Colors.primary : Colors.textPrimary }]}>{txn.amount}</Text>
              <View style={[styles.txnBadge, { backgroundColor: txn.paid ? '#E8F5EE' : '#FFF7ED' }]}>
                <Text style={[styles.txnBadgeText, { color: txn.paid ? '#2D9B5A' : '#DD6B20' }]}>{txn.status}</Text>
              </View>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing[5], marginBottom: Spacing[5] },
  menuBtn: { width: 44, height: 44, borderRadius: BorderRadius.lg, backgroundColor: Colors.card, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['2xl'], color: Colors.textPrimary, letterSpacing: -0.4 },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.base, color: '#fff' },

  summaryRow: { flexDirection: 'row', gap: Spacing[3], paddingHorizontal: Spacing[5], marginBottom: Spacing[4] },
  summaryCard: { backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], padding: Spacing[4], shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 12, elevation: 3 },
  summaryChip: { alignSelf: 'flex-start', backgroundColor: Colors.primaryLight, borderRadius: BorderRadius.full, paddingHorizontal: Spacing[2], paddingVertical: 2, marginBottom: Spacing[2] },
  summaryChipText: { fontFamily: Typography.Fonts.bodyBold, fontSize: 9, color: Colors.primary, letterSpacing: 0.6 },
  summaryNum: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['2xl'], color: Colors.textPrimary, letterSpacing: -0.4, marginBottom: 4 },
  trendRow: { flexDirection: 'row', alignItems: 'center', gap: 3, marginBottom: 2 },
  trendText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.xs, color: '#2D9B5A' },
  summaryCompare: { fontFamily: Typography.Fonts.bodyRegular, fontSize: 10, color: Colors.textTertiary },

  chartCard: { marginHorizontal: Spacing[5], marginBottom: Spacing[4], backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], padding: Spacing[4], shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 12, elevation: 3 },
  chartHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing[4] },
  chartTitle: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  periodBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Colors.pageBg, borderRadius: BorderRadius.lg, paddingHorizontal: Spacing[3], paddingVertical: Spacing[1], borderWidth: 1, borderColor: Colors.border },
  periodText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.xs, color: Colors.textSecondary },
  chartArea: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  barCol: { flex: 1, alignItems: 'center', gap: Spacing[2] },
  barTrack: { width: '75%', justifyContent: 'flex-end' },
  bar: { width: '100%', borderRadius: BorderRadius.md },
  barLabel: { fontFamily: Typography.Fonts.bodyMedium, fontSize: 10, color: Colors.textSecondary },

  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing[5], marginBottom: Spacing[3] },
  sectionTitle: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.lg, color: Colors.textPrimary },
  viewAll: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.xs, color: Colors.primary, letterSpacing: 0.8 },

  topGroundCard: { flexDirection: 'row', alignItems: 'center', marginHorizontal: Spacing[5], marginBottom: Spacing[3], backgroundColor: Colors.card, borderRadius: BorderRadius.xl, padding: Spacing[4], shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 8, elevation: 1 },
  groundIcon: { width: 44, height: 44, borderRadius: BorderRadius.xl, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginRight: Spacing[3] },
  groundInfo: { flex: 1 },
  groundName: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary, marginBottom: 2 },
  groundSub: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary },
  groundRevenue: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.base, color: Colors.primary },

  txnCard: { flexDirection: 'row', alignItems: 'center', marginHorizontal: Spacing[5], marginBottom: Spacing[3], backgroundColor: Colors.card, borderRadius: BorderRadius.xl, padding: Spacing[4], shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 8, elevation: 1 },
  txnIconBox: { width: 40, height: 40, borderRadius: BorderRadius.xl, alignItems: 'center', justifyContent: 'center', marginRight: Spacing[3] },
  txnInfo: { flex: 1 },
  txnId: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary, marginBottom: 2 },
  txnVenueTime: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary },
  txnRight: { alignItems: 'flex-end', gap: Spacing[1] },
  txnAmount: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.base },
  txnBadge: { borderRadius: BorderRadius.full, paddingHorizontal: Spacing[2], paddingVertical: 2 },
  txnBadgeText: { fontFamily: Typography.Fonts.bodyBold, fontSize: 10, letterSpacing: 0.4 },
});
