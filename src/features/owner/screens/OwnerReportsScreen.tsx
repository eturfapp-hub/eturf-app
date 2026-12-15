import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';
import { LoadMoreButton } from '../../../components/ui/LoadMoreButton';
import { DataService } from '../../../services/data.service';
import { ErrorState } from '../../../components/shared/ErrorState';
import { errorMessage } from '../../../utils/errors';
import type { Booking } from '../../../types/models';
import { BookingDetailModal } from '../components/BookingDetailModal';

const BAR_CONTAINER_H = 160;

type Summary = { revenue: number; bookings: number; revenueTrend: number; bookingsTrend: number };
type ChartPoint = { day: string; revenue: number; bookings: number };
type TopGround = { venueId: string; name: string; coverImage: string; totalRevenue: number; totalBookings: number; avgRating: number };

function fmtDate(iso?: string) {
  if (!iso) return 'N/A';
  const d = new Date(iso.includes('T') ? iso : `${iso}T00:00:00`);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export default function OwnerReportsScreen() {
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<'week' | 'month'>('week');
  const [summary, setSummary] = useState<Summary | null>(null);
  const [chart, setChart] = useState<ChartPoint[]>([]);
  const [topGrounds, setTopGrounds] = useState<TopGround[]>([]);
  const [transactions, setTransactions] = useState<Booking[]>([]);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [txnPage, setTxnPage] = useState(1);
  const [txnTotal, setTxnTotal] = useState(0);
  const [txnLoading, setTxnLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [moreError, setMoreError] = useState<string | null>(null);
  const TXN_PAGE_SIZE = 10;

  const hasMoreTxns = transactions.length < txnTotal;

  const loadMoreTxns = () => {
    if (txnLoading || !hasMoreTxns) return;
    const nextPage = txnPage + 1;
    setTxnLoading(true);
    setMoreError(null);
    DataService.getTransactions(nextPage, TXN_PAGE_SIZE)
      .then((d: { transactions: Booking[]; total?: number }) => {
        setTransactions((prev) => [...prev, ...d.transactions]);
        if (typeof d.total === 'number') {
          setTxnTotal(d.total);
        }
        setTxnPage(nextPage);
      })
      .catch((e) => setMoreError(errorMessage(e, 'Could not load more transactions.')))
      .finally(() => setTxnLoading(false));
  };

  // A failed summary must not leave the previous period's numbers on screen under the new label.
  const loadSummary = () =>
    DataService.getReportSummary(period)
      .then(setSummary)
      .catch((e) => {
        setSummary(null);
        setLoadError(errorMessage(e, 'Could not load your report.'));
      });

  useEffect(() => {
    loadSummary();
  }, [period]);

  const loadRest = () => {
    Promise.all([
      DataService.getWeeklyChart().then(setChart),
      DataService.getTopGrounds().then(setTopGrounds),
      DataService.getTransactions(1, TXN_PAGE_SIZE).then((d: { transactions: Booking[]; total?: number }) => {
        setTransactions(d.transactions);
        setTxnTotal(typeof d.total === 'number' ? d.total : d.transactions.length);
        setTxnPage(1);
      }),
    ])
      .catch((e) => setLoadError(errorMessage(e, 'Could not load your report.')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadRest();
  }, []);

  const retryAll = () => {
    setLoadError(null);
    setLoading(true);
    loadSummary();
    loadRest();
  };

  if (loading) {
    return (
      <View style={styles.screen}>
        <LoadingSpinner fullScreen message="Loading reports..." />
      </View>
    );
  }

  if (loadError) {
    return (
      <View style={[styles.screen, { justifyContent: 'center' }]}>
        <ErrorState message={loadError} onRetry={retryAll} />
      </View>
    );
  }

  const maxChartVal = Math.max(1, ...chart.map((c) => c.revenue));

  return (
    <View style={styles.screen}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: insets.top + Spacing[3], paddingBottom: insets.bottom + Spacing[8] }}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Reports</Text>
        </View>

        {/* Period toggle */}
        <View style={styles.periodRow}>
          <TouchableOpacity style={styles.periodBtn} activeOpacity={0.8} onPress={() => setPeriod(period === 'week' ? 'month' : 'week')}>
            <Text style={styles.periodText}>{period === 'week' ? 'Last 7 Days' : 'Last 30 Days'}</Text>
            <Icon name="swap-horizontal" size={14} color={Colors.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* Summary cards */}
        <View style={styles.summaryRow}>
          <View style={[styles.summaryCard, { flex: 1 }]}>
            <View style={styles.summaryChip}>
              <Text style={styles.summaryChipText}>TOTAL REVENUE</Text>
            </View>
            <Text style={styles.summaryNum}>৳{(summary?.revenue ?? 0).toLocaleString()}</Text>
            <View style={styles.trendRow}>
              <Icon name={(summary?.revenueTrend ?? 0) >= 0 ? 'trending-up' : 'trending-down'} size={14} color={(summary?.revenueTrend ?? 0) >= 0 ? '#2D9B5A' : '#E53E3E'} />
              <Text style={[styles.trendText, (summary?.revenueTrend ?? 0) < 0 && { color: '#E53E3E' }]}>{(summary?.revenueTrend ?? 0) >= 0 ? '+' : ''}{summary?.revenueTrend ?? 0}%</Text>
            </View>
            <Text style={styles.summaryCompare}>vs previous {period === 'week' ? '7 days' : '30 days'}</Text>
          </View>
          <View style={[styles.summaryCard, { flex: 1 }]}>
            <View style={styles.summaryChip}>
              <Text style={styles.summaryChipText}>TOTAL BOOKINGS</Text>
            </View>
            <Text style={styles.summaryNum}>{summary?.bookings ?? 0}</Text>
            <View style={styles.trendRow}>
              <Icon name={(summary?.bookingsTrend ?? 0) >= 0 ? 'trending-up' : 'trending-down'} size={14} color={(summary?.bookingsTrend ?? 0) >= 0 ? '#2D9B5A' : '#E53E3E'} />
              <Text style={[styles.trendText, (summary?.bookingsTrend ?? 0) < 0 && { color: '#E53E3E' }]}>{(summary?.bookingsTrend ?? 0) >= 0 ? '+' : ''}{summary?.bookingsTrend ?? 0}%</Text>
            </View>
            <Text style={styles.summaryCompare}>vs previous {period === 'week' ? '7 days' : '30 days'}</Text>
          </View>
        </View>

        {/* Weekly Performance */}
        <View style={styles.chartCard}>
          <View style={styles.chartHeader}>
            <Text style={styles.chartTitle}>Weekly Performance</Text>
          </View>

          {/* Bar chart */}
          <View style={styles.chartArea}>
            {chart.map((item, idx) => {
              const barHeight = Math.max(8, (item.revenue / maxChartVal) * BAR_CONTAINER_H);
              const isMax = item.revenue === maxChartVal && item.revenue > 0;
              return (
                <View key={item.day ? `${item.day}-${idx}` : `chart-${idx}`} style={styles.barCol}>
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
        {topGrounds.length === 0 ? (
          <Text style={styles.emptyText}>No booking activity yet.</Text>
        ) : (
          topGrounds.map((g, idx) => (
            <View key={g.venueId ?? (g as any)._id ?? `ground-${idx}`} style={styles.topGroundCard}>
              <View style={styles.groundIcon}>
                <Icon name="football" size={20} color={Colors.primary} />
              </View>
              <View style={styles.groundInfo}>
                <Text style={styles.groundName}>{g.name}</Text>
                <Text style={styles.groundSub}>{g.totalBookings} Bookings</Text>
              </View>
              <Text style={styles.groundRevenue}>৳{g.totalRevenue.toLocaleString()}</Text>
            </View>
          ))
        )}

        {/* Transactions */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Transactions</Text>
          {txnLoading && <ActivityIndicator size="small" color={Colors.primary} />}
          {moreError ? <ErrorState message={moreError} onRetry={loadMoreTxns} /> : null}
        </View>

        {transactions.length === 0 ? (
          <Text style={styles.emptyText}>No transactions yet.</Text>
        ) : (
          transactions.map((txn, idx) => {
            const paid = txn.paymentStatus === 'paid';
            const itemKey = txn.bookingId ?? (txn as any)._id ?? txn.bookingRef ?? `txn-${idx}`;
            const amountVal = txn.totalAmount ?? (txn as any).amount ?? 0;
            return (
              <TouchableOpacity
                key={itemKey}
                style={styles.txnCard}
                activeOpacity={0.7}
                onPress={() => setSelectedBooking(txn)}
              >
                <View style={[styles.txnIconBox, { backgroundColor: paid ? Colors.primaryLight : '#FFF7ED' }]}>
                  <Icon name={paid ? 'checkmark-circle' : 'time'} size={18} color={paid ? Colors.primary : '#DD6B20'} />
                </View>
                <View style={styles.txnInfo}>
                  <Text style={styles.txnId}>#{txn.bookingRef ?? txn.bookingId ?? (txn as any)._id}</Text>
                  <Text style={styles.txnVenueTime}>{txn.venueName || 'Turf Arena'} · {fmtDate(txn.date)}</Text>
                </View>
                <View style={styles.txnRight}>
                  <Text style={[styles.txnAmount, { color: paid ? Colors.primary : Colors.textPrimary }]}>৳{amountVal.toLocaleString()}</Text>
                  <View style={[styles.txnBadge, { backgroundColor: paid ? '#E8F5EE' : '#FFF7ED' }]}>
                    <Text style={[styles.txnBadgeText, { color: paid ? '#2D9B5A' : '#DD6B20' }]}>{paid ? 'PAID' : 'UNPAID'}</Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })
        )}

        <LoadMoreButton
          hasMore={hasMoreTxns}
          isLoading={txnLoading}
          onLoadMore={loadMoreTxns}
        />
      </ScrollView>

      {/* Booking Detail Modal (Same as Booking History) */}
      <BookingDetailModal
        booking={selectedBooking}
        visible={!!selectedBooking}
        onClose={() => setSelectedBooking(null)}
        onStatusUpdated={(updated) => {
          setTransactions((prev) =>
            prev.map((t) => {
              const tId = t.bookingId ?? (t as any)._id;
              const uId = updated.bookingId ?? (updated as any)._id;
              return tId === uId ? { ...t, ...updated } : t;
            })
          );
          setSelectedBooking((prev) => (prev ? { ...prev, ...updated } : null));
          // Refresh report summary to reflect updated revenue/bookings
          loadSummary();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  header: { paddingHorizontal: Spacing[5], marginBottom: Spacing[4] },
  headerTitle: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['2xl'], color: Colors.textPrimary, letterSpacing: -0.4 },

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
  periodRow: { paddingHorizontal: Spacing[5], marginBottom: Spacing[3], alignItems: 'flex-end' },
  periodBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Colors.pageBg, borderRadius: BorderRadius.lg, paddingHorizontal: Spacing[3], paddingVertical: Spacing[1], borderWidth: 1, borderColor: Colors.border },
  emptyText: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textTertiary, textAlign: 'center', marginHorizontal: Spacing[5], marginBottom: Spacing[3] },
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
