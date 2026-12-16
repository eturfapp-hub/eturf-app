import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { OwnerSettingsScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { DataService } from '../../../services/data.service';
import type { PayoutMethod, PayoutTransaction, PayoutBalanceSummary } from '../../../types/models';

type Props = OwnerSettingsScreenProps<'PayoutMethods'>;

const MIN_PAYOUT_AMOUNT = 500;
const STATUS_TABS = ['all', 'pending', 'processing', 'completed'] as const;

function maskAccount(num?: string) {
  if (!num) return '';
  const last4 = num.slice(-4);
  return `•••• •••• •••• ${last4}`;
}

function formatCurrency(amount: number) {
  return `৳${amount.toLocaleString('en-BD')}`;
}

function formatDate(iso: string) {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export default function PayoutMethodsScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [methods, setMethods] = useState<PayoutMethod[]>([]);
  const [transactions, setTransactions] = useState<PayoutTransaction[]>([]);
  // Zeroes are only a placeholder before the first successful load; they are never
  // shown to the owner while loadError is set (an error card is shown instead).
  const [balance, setBalance] = useState<PayoutBalanceSummary>({
    availableBalance: 0,
    totalSettled: 0,
    totalProcessing: 0,
    currency: 'BDT',
  });
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Filter state
  const [selectedStatus, setSelectedStatus] = useState<(typeof STATUS_TABS)[number]>('all');

  // Request Payout Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [amountStr, setAmountStr] = useState('10000');
  const [selectedDestId, setSelectedDestId] = useState<string>('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      setIsLoading(true);
      setLoadError(null);
      const [mList, bInfo, txList] = await Promise.all([
        DataService.getPayoutMethods(),
        DataService.getPayoutBalance(),
        DataService.getPayoutTransactions(),
      ]);
      setMethods(mList);
      setBalance(bInfo);
      setTransactions(txList);
    } catch (err: any) {
      setLoadError(err?.message || 'Could not load your earnings. Check your connection and try again.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData]),
  );

  const active = methods.find((m) => m.isDefault) ?? methods.find((m) => m.type === 'bank');

  // Destination options for withdrawal
  const destinationOptions = useMemo(() => {
    const list: Array<{ id: string; label: string; detail: string; method: string; type: 'bank' | 'mfs' }> = [];
    if (active) {
      list.push({
        id: active._id,
        label: active.bankName ?? 'Primary Bank Account',
        detail: maskAccount(active.accountNumber),
        method: 'Bank Transfer',
        type: 'bank',
      });
    }
    methods
      .filter((m) => m.type !== 'bank' && m._id !== active?._id)
      .forEach((m) => {
        list.push({
          id: m._id,
          label: `${m.type.toUpperCase()} Wallet`,
          detail: m.mfsPhone ?? 'MFS Phone',
          method: m.type.toUpperCase(),
          type: 'mfs',
        });
      });
    return list;
  }, [active, methods]);

  // Open modal with preselected destination
  const handleOpenRequestModal = () => {
    setErrorMsg(null);
    setAmountStr('10000');
    setNotes('');
    if (destinationOptions.length > 0) {
      setSelectedDestId(destinationOptions[0].id);
    }
    setIsModalOpen(true);
  };

  const handleQuickAdd = (inc: number) => {
    const current = parseInt(amountStr, 10) || 0;
    const next = Math.min(balance.availableBalance, current + inc);
    setAmountStr(String(next));
  };

  const handleSetMax = () => {
    setAmountStr(String(balance.availableBalance));
  };

  const handleSubmitRequest = async () => {
    const parsedAmount = parseInt(amountStr, 10);
    if (isNaN(parsedAmount) || parsedAmount < MIN_PAYOUT_AMOUNT) {
      setErrorMsg(`Minimum payout amount is ৳${MIN_PAYOUT_AMOUNT}.`);
      return;
    }
    if (parsedAmount > balance.availableBalance) {
      setErrorMsg(`Amount cannot exceed available balance (${formatCurrency(balance.availableBalance)}).`);
      return;
    }
    const dest = destinationOptions.find((d) => d.id === selectedDestId);
    if (!dest) {
      setErrorMsg('Please select a valid destination for payout.');
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMsg(null);
      const newTx = await DataService.requestPayout({
        amount: parsedAmount,
        destination: `${dest.label} (${dest.detail})`,
        method: dest.method,
        notes: notes.trim() || undefined,
      });

      // Show the new request immediately, then re-read the real balance from the server.
      setTransactions((prev) => [newTx, ...prev]);
      void loadData();

      setIsModalOpen(false);
      setSuccessBanner(`Withdrawal request of ${formatCurrency(parsedAmount)} submitted successfully!`);
      setTimeout(() => setSuccessBanner(null), 5000);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not submit payout request. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filtered transactions
  const filteredTransactions = useMemo(() => {
    if (selectedStatus === 'all') return transactions;
    return transactions.filter((t) => t.status === selectedStatus);
  }, [transactions, selectedStatus]);

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader title="Payouts & Withdrawals" onBack={() => navigation.goBack()} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: Spacing[4], paddingBottom: insets.bottom + Spacing[10] }}
      >
        {/* Success Banner */}
        {successBanner ? (
          <View style={styles.successBanner}>
            <Icon name="checkmark-circle" size={18} color="#059669" />
            <Text style={styles.successBannerText}>{successBanner}</Text>
          </View>
        ) : null}

        {/* Intro Chip */}
        <Text style={styles.sectionChip}>REVENUE & WITHDRAWALS</Text>
        <Text style={styles.headline}>
          Manage your <Text style={{ color: Colors.primary }}>earnings</Text> & payouts.
        </Text>

        {loadError ? (
          <View style={styles.loadErrorCard}>
            <Icon name="alert-circle" size={28} color={Colors.error} />
            <Text style={styles.loadErrorText}>{loadError}</Text>
            <TouchableOpacity style={styles.loadErrorBtn} activeOpacity={0.8} onPress={loadData}>
              <Text style={styles.loadErrorBtnText}>Try again</Text>
            </TouchableOpacity>
          </View>
        ) : (
        <View style={styles.heroCard}>
          <View style={styles.heroTopRow}>
            <View>
              <Text style={styles.heroSubLabel}>AVAILABLE FOR WITHDRAWAL</Text>
              <Text style={styles.heroBalance}>{formatCurrency(balance.availableBalance)}</Text>
            </View>
            <View style={styles.heroWalletIcon}>
              <Icon name="wallet" size={26} color="#fff" />
            </View>
          </View>

          {/* Metrics summary pills */}
          <View style={styles.metricsPillsRow}>
            <View style={styles.metricPill}>
              <Icon name="time" size={12} color="#4F46E5" />
              <Text style={styles.metricPillText}>
                Processing: <Text style={{ fontFamily: Typography.Fonts.bodyBold }}>{formatCurrency(balance.totalProcessing)}</Text>
              </Text>
            </View>
            <View style={styles.metricPill}>
              <Icon name="checkmark-circle" size={12} color="#059669" />
              <Text style={styles.metricPillText}>
                Settled: <Text style={{ fontFamily: Typography.Fonts.bodyBold }}>{formatCurrency(balance.totalSettled)}</Text>
              </Text>
            </View>
          </View>

          {/* Request Payout Button */}
          <TouchableOpacity
            style={[styles.requestPayoutBtn, balance.availableBalance < MIN_PAYOUT_AMOUNT && styles.requestPayoutBtnDisabled]}
            activeOpacity={0.8}
            onPress={handleOpenRequestModal}
            disabled={balance.availableBalance < MIN_PAYOUT_AMOUNT}
          >
            <Icon name="arrow-up" size={18} color="#fff" />
            <Text style={styles.requestPayoutBtnText}>Request Payout</Text>
          </TouchableOpacity>
        </View>
        )}

        {/* Active Destination Card */}
        <Text style={styles.subSectionTitle}>Active Payout Destination</Text>
        {active ? (
          <View style={styles.bankCard}>
            <View style={styles.bankCardTop}>
              <View style={styles.bankIconBox}>
                <Icon name="business" size={20} color="#fff" />
              </View>
              <View style={[styles.verifiedPill, active.verificationStatus !== 'verified' && styles.pendingPill]}>
                <Icon
                  name={active.verificationStatus === 'verified' ? 'checkmark-circle' : 'time'}
                  size={12}
                  color={active.verificationStatus === 'verified' ? Colors.primary : '#B5581A'}
                />
                <Text style={[styles.verifiedText, active.verificationStatus !== 'verified' && { color: '#B5581A' }]}>
                  {active.verificationStatus.toUpperCase()}
                </Text>
              </View>
            </View>
            <Text style={styles.bankName}>{active.bankName ?? active.type.toUpperCase()}</Text>
            <Text style={styles.bankNumber}>{maskAccount(active.accountNumber)}</Text>
            <View style={styles.bankDivider} />
            <View style={styles.bankBottom}>
              <Text style={styles.settlementText}>Cycle: {active.settlementCycle}</Text>
              <TouchableOpacity onPress={() => navigation.navigate('EditPayoutDetails', { methodId: active._id })} activeOpacity={0.7}>
                <Text style={styles.editLink}>Edit Details</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={styles.emptyBankCard}>
            <Icon name="business-outline" size={22} color={Colors.textTertiary} />
            <Text style={styles.emptyText}>No primary destination linked yet.</Text>
          </View>
        )}

        {/* Available Channels */}
        <Text style={styles.subSectionTitle}>Payout Channels</Text>
        <View style={styles.channelsCard}>
          <TouchableOpacity
            style={styles.channelRow}
            activeOpacity={0.7}
            onPress={() => navigation.navigate('MFSGateways')}
          >
            <View style={styles.channelIcon}>
              <Icon name="phone-portrait-outline" size={18} color={Colors.textSecondary} />
            </View>
            <View style={styles.channelInfo}>
              <Text style={styles.channelLabel}>Mobile Financial Services</Text>
              <Text style={styles.channelSub}>bKash, Nagad, Upay</Text>
            </View>
            <Icon name="chevron-forward" size={18} color={Colors.textTertiary} />
          </TouchableOpacity>
          <View style={styles.channelDivider} />
          <TouchableOpacity
            style={[styles.channelRow, styles.channelRowDashed]}
            activeOpacity={0.7}
            onPress={() => navigation.navigate('AddBankAccount')}
          >
            <View style={[styles.channelIcon, styles.channelIconGreen]}>
              <Icon name="add" size={20} color={Colors.primary} />
            </View>
            <View style={styles.channelInfo}>
              <Text style={[styles.channelLabel, { color: Colors.primary }]}>Add New Bank Account</Text>
              <Text style={styles.channelSub}>Connect a new financial institution</Text>
            </View>
            <Icon name="arrow-forward" size={18} color={Colors.primary} />
          </TouchableOpacity>
        </View>

        {/* Payout History Section */}
        <View style={styles.historyHeaderRow}>
          <Text style={styles.subSectionTitle}>Payout History</Text>
          <View style={styles.historyCountBadge}>
            <Text style={styles.historyCountText}>{transactions.length}</Text>
          </View>
        </View>

        {/* Filter Tabs */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterTabsRow}>
          {STATUS_TABS.map((tab) => {
            const isActive = selectedStatus === tab;
            return (
              <TouchableOpacity
                key={tab}
                style={[styles.filterTab, isActive && styles.filterTabActive]}
                onPress={() => setSelectedStatus(tab)}
                activeOpacity={0.7}
              >
                <Text style={[styles.filterTabText, isActive && styles.filterTabTextActive]}>
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Transaction Cards List */}
        {isLoading ? (
          <View style={{ paddingVertical: Spacing[6], alignItems: 'center' }}>
            <ActivityIndicator size="small" color={Colors.primary} />
          </View>
        ) : loadError ? null : filteredTransactions.length === 0 ? (
          <View style={styles.emptyHistoryBox}>
            <Icon name="cash-outline" size={32} color={Colors.textTertiary} />
            <Text style={styles.emptyHistoryTitle}>No Payouts Found</Text>
            <Text style={styles.emptyHistorySub}>
              {selectedStatus === 'all'
                ? 'You have not made any withdrawal requests yet.'
                : `No payouts with status "${selectedStatus}".`}
            </Text>
          </View>
        ) : (
          filteredTransactions.map((tx, idx) => {
            const isCompleted = tx.status === 'completed';
            const isProcessing = tx.status === 'processing';
            const isPending = tx.status === 'pending';
            const txKey = tx.id || tx._id || `tx-${idx}`;

            return (
              <View key={txKey} style={styles.txCard}>
                <View style={styles.txCardTop}>
                  <View style={styles.txRefBox}>
                    <Text style={styles.txRefText}>{tx.reference}</Text>
                    <Text style={styles.txDateText}>{formatDate(tx.createdAt)}</Text>
                  </View>
                  <View
                    style={[
                      styles.statusPill,
                      isCompleted && styles.statusCompleted,
                      isProcessing && styles.statusProcessing,
                      isPending && styles.statusPending,
                      !isCompleted && !isProcessing && !isPending && styles.statusFailed,
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusPillText,
                        isCompleted && { color: '#059669' },
                        isProcessing && { color: '#2563EB' },
                        isPending && { color: '#D97706' },
                        !isCompleted && !isProcessing && !isPending && { color: '#DC2626' },
                      ]}
                    >
                      {tx.status.toUpperCase()}
                    </Text>
                  </View>
                </View>

                <View style={styles.txCardBody}>
                  <View style={styles.txDestRow}>
                    <Icon
                      name={tx.method.toLowerCase().includes('bank') ? 'business-outline' : 'phone-portrait-outline'}
                      size={15}
                      color={Colors.textSecondary}
                    />
                    <Text style={styles.txDestText} numberOfLines={1}>
                      {tx.destination}
                    </Text>
                  </View>
                  <Text style={styles.txAmountText}>{formatCurrency(tx.amount)}</Text>
                </View>

                {tx.notes ? (
                  <View style={styles.txNotesBox}>
                    <Text style={styles.txNotesText}>Note: {tx.notes}</Text>
                  </View>
                ) : null}
              </View>
            );
          })
        )}

        {/* Info Box */}
        <View style={styles.infoBox}>
          <Icon name="information-circle-outline" size={18} color={Colors.textTertiary} />
          <Text style={styles.infoText}>
            Payouts are processed automatically according to your channel settlement cycle (Bank: 24–48h, MFS: Instant to 2 hours). Minimum request is ৳500.
          </Text>
        </View>
      </ScrollView>

      {/* Request Payout Modal */}
      <Modal
        visible={isModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => !isSubmitting && setIsModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => !isSubmitting && setIsModalOpen(false)}
          />
          <View style={[styles.modalSheet, { paddingBottom: insets.bottom + Spacing[4] }]}>
            <View style={styles.grabber} />
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Request Payout</Text>
                <Text style={styles.modalSub}>Withdraw earnings to your linked destination.</Text>
              </View>
              <TouchableOpacity onPress={() => setIsModalOpen(false)} disabled={isSubmitting}>
                <Icon name="close" size={24} color={Colors.textTertiary} />
              </TouchableOpacity>
            </View>

            {/* Error Message */}
            {errorMsg ? (
              <View style={styles.modalErrorBox}>
                <Icon name="alert-circle" size={16} color="#DC2626" />
                <Text style={styles.modalErrorText}>{errorMsg}</Text>
              </View>
            ) : null}

            {/* Available Balance Pill */}
            <View style={styles.modalBalancePill}>
              <View>
                <Text style={styles.modalBalanceLabel}>AVAILABLE FOR WITHDRAWAL</Text>
                <Text style={styles.modalBalanceValue}>{formatCurrency(balance.availableBalance)}</Text>
              </View>
              <View style={styles.modalBalanceIcon}>
                <Icon name="wallet" size={20} color={Colors.primary} />
              </View>
            </View>

            {/* Amount Field */}
            <View style={styles.fieldWrap}>
              <Text style={styles.fieldLabel}>Withdrawal Amount (৳)</Text>
              <View style={styles.inputBox}>
                <Text style={styles.prefixText}>৳</Text>
                <TextInput accessibilityLabel="Withdrawal amount (৳)"
                  style={styles.input}
                  keyboardType="numeric"
                  value={amountStr}
                  onChangeText={setAmountStr}
                  placeholder="10000"
                  placeholderTextColor={Colors.textTertiary}
                  editable={!isSubmitting}
                />
              </View>

              {/* Quick Increment Chips */}
              <View style={styles.quickChipsRow}>
                <TouchableOpacity style={styles.quickChip} onPress={() => handleQuickAdd(1000)}>
                  <Text style={styles.quickChipText}>+৳1,000</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.quickChip} onPress={() => handleQuickAdd(5000)}>
                  <Text style={styles.quickChipText}>+৳5,000</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.quickChip} onPress={() => handleQuickAdd(10000)}>
                  <Text style={styles.quickChipText}>+৳10,000</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.quickChip, styles.quickChipMax]} onPress={handleSetMax}>
                  <Text style={[styles.quickChipText, { color: Colors.primary }]}>Max</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Destination Picker */}
            <View style={styles.fieldWrap}>
              <Text style={styles.fieldLabel}>Payout Destination</Text>
              {destinationOptions.length === 0 ? (
                <Text style={styles.noDestText}>No payout destinations linked. Please add one first.</Text>
              ) : (
                destinationOptions.map((opt, idx) => {
                  const isSelected = selectedDestId === opt.id;
                  const optKey = opt.id || (opt as any)._id || `dest-${idx}`;
                  return (
                    <TouchableOpacity
                      key={optKey}
                      style={[styles.destOptionCard, isSelected && styles.destOptionCardActive]}
                      onPress={() => setSelectedDestId(opt.id)}
                      activeOpacity={0.7}
                    >
                      <View style={styles.destLeft}>
                        <View style={[styles.destIconBox, isSelected && styles.destIconBoxActive]}>
                          <Icon
                            name={opt.type === 'bank' ? 'business' : 'phone-portrait-outline'}
                            size={18}
                            color={isSelected ? Colors.primary : Colors.textSecondary}
                          />
                        </View>
                        <View>
                          <Text style={styles.destLabelText}>{opt.label}</Text>
                          <Text style={styles.destDetailText}>{opt.detail}</Text>
                        </View>
                      </View>
                      {isSelected ? (
                        <View style={styles.checkCircle}>
                          <Icon name="checkmark" size={14} color="#fff" />
                        </View>
                      ) : null}
                    </TouchableOpacity>
                  );
                })
              )}
            </View>

            {/* Remarks / Notes */}
            <View style={styles.fieldWrap}>
              <Text style={styles.fieldLabel}>Remarks (Optional)</Text>
              <TextInput accessibilityLabel="Withdrawal note"
                style={[styles.inputBox, { height: 44 }]}
                value={notes}
                onChangeText={setNotes}
                placeholder="e.g. Weekly turf revenue withdrawal"
                placeholderTextColor={Colors.textTertiary}
                editable={!isSubmitting}
              />
            </View>

            {/* Submit CTA */}
            <TouchableOpacity
              style={[styles.modalSubmitBtn, isSubmitting && styles.modalSubmitBtnDisabled]}
              onPress={handleSubmitRequest}
              disabled={isSubmitting || destinationOptions.length === 0}
              activeOpacity={0.8}
            >
              {isSubmitting ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <>
                  <Icon name="arrow-up" size={18} color="#fff" />
                  <Text style={styles.modalSubmitText}>Submit Withdrawal Request</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  loadErrorCard: {
    alignItems: 'center',
    gap: Spacing[3],
    padding: Spacing[5],
    marginBottom: Spacing[4],
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  loadErrorText: {
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: Typography.fontSize.base,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  loadErrorBtn: {
    paddingHorizontal: Spacing[5],
    paddingVertical: Spacing[2],
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.primary,
  },
  loadErrorBtnText: { fontFamily: Typography.Fonts.bodyBold, color: '#fff' },

  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: BorderRadius.xl,
    padding: Spacing[3],
    marginBottom: Spacing[4],
  },
  successBannerText: {
    flex: 1,
    fontFamily: Typography.Fonts.bodyMedium,
    fontSize: Typography.fontSize.xs,
    color: '#065F46',
  },

  sectionChip: {
    fontFamily: Typography.Fonts.bodyBold,
    fontSize: 10,
    color: Colors.primary,
    letterSpacing: 1.4,
    marginBottom: Spacing[1],
  },
  headline: {
    fontFamily: Typography.Fonts.displayBold,
    fontSize: Typography.fontSize['2xl'],
    color: Colors.textPrimary,
    letterSpacing: -0.4,
    marginBottom: Spacing[4],
  },

  // Hero Card
  heroCard: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius['2xl'],
    padding: Spacing[5],
    marginBottom: Spacing[5],
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
    elevation: 4,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing[3],
  },
  heroSubLabel: {
    fontFamily: Typography.Fonts.bodyBold,
    fontSize: 10,
    color: Colors.primary,
    letterSpacing: 1,
  },
  heroBalance: {
    fontFamily: Typography.Fonts.displayBold,
    fontSize: Typography.fontSize['3xl'],
    color: Colors.textPrimary,
    letterSpacing: -0.5,
    marginTop: 2,
  },
  heroWalletIcon: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.xl,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricsPillsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
    marginBottom: Spacing[4],
  },
  metricPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.pageBg,
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing[3],
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  metricPillText: {
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: 11,
    color: Colors.textSecondary,
  },
  requestPayoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing[2],
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.xl,
    paddingVertical: Spacing[3],
  },
  requestPayoutBtnDisabled: { opacity: 0.5 },
  requestPayoutBtnText: {
    fontFamily: Typography.Fonts.bodyBold,
    fontSize: Typography.fontSize.sm,
    color: '#fff',
  },

  subSectionTitle: {
    fontFamily: Typography.Fonts.displayBold,
    fontSize: Typography.fontSize.base,
    color: Colors.textPrimary,
    marginBottom: Spacing[3],
  },

  bankCard: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius['2xl'],
    padding: Spacing[4],
    marginBottom: Spacing[5],
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  bankCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing[3],
  },
  bankIconBox: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifiedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.primaryLight,
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing[2.5],
    paddingVertical: 3,
  },
  verifiedText: {
    fontFamily: Typography.Fonts.bodyBold,
    fontSize: 10,
    color: Colors.primary,
    letterSpacing: 0.5,
  },
  pendingPill: { backgroundColor: '#FFF7ED' },
  emptyBankCard: {
    alignItems: 'center',
    gap: Spacing[2],
    backgroundColor: Colors.card,
    borderRadius: BorderRadius['2xl'],
    padding: Spacing[5],
    marginBottom: Spacing[5],
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  emptyText: {
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: Typography.fontSize.sm,
    color: Colors.textTertiary,
  },
  bankName: {
    fontFamily: Typography.Fonts.displayBold,
    fontSize: Typography.fontSize.lg,
    color: Colors.textPrimary,
    marginBottom: 2,
  },
  bankNumber: {
    fontFamily: Typography.Fonts.bodyMedium,
    fontSize: Typography.fontSize.sm,
    color: Colors.textSecondary,
    letterSpacing: 1.5,
    marginBottom: Spacing[3],
  },
  bankDivider: { height: 1, backgroundColor: Colors.borderLight, marginBottom: Spacing[2.5] },
  bankBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  settlementText: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.xs, color: Colors.textSecondary },
  editLink: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.xs, color: Colors.primary },

  channelsCard: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius['2xl'],
    marginBottom: Spacing[5],
    borderWidth: 1,
    borderColor: Colors.borderLight,
    overflow: 'hidden',
  },
  channelRow: { flexDirection: 'row', alignItems: 'center', padding: Spacing[4] },
  channelRowDashed: { borderTopWidth: 0 },
  channelIcon: {
    width: 38,
    height: 38,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.pageBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing[3],
  },
  channelIconGreen: { backgroundColor: Colors.primaryLight, borderWidth: 1, borderColor: Colors.primary },
  channelInfo: { flex: 1 },
  channelLabel: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.textPrimary, marginBottom: 2 },
  channelSub: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.textSecondary },
  channelDivider: { height: 1, backgroundColor: Colors.borderLight, marginLeft: Spacing[4] + 38 + Spacing[3] },

  // History Section
  historyHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing[2],
  },
  historyCountBadge: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: Spacing[2.5],
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
  },
  historyCountText: {
    fontFamily: Typography.Fonts.bodyBold,
    fontSize: Typography.fontSize.xs,
    color: Colors.primary,
  },
  filterTabsRow: {
    flexDirection: 'row',
    gap: Spacing[2],
    marginBottom: Spacing[3],
  },
  filterTab: {
    paddingHorizontal: Spacing[4],
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  filterTabActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterTabText: {
    fontFamily: Typography.Fonts.bodyMedium,
    fontSize: Typography.fontSize.xs,
    color: Colors.textSecondary,
  },
  filterTabTextActive: {
    fontFamily: Typography.Fonts.bodyBold,
    color: '#fff',
  },

  // Transactions
  txCard: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    padding: Spacing[4],
    borderWidth: 1,
    borderColor: Colors.borderLight,
    marginBottom: Spacing[2.5],
  },
  txCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing[2],
  },
  txRefBox: {},
  txRefText: {
    fontFamily: Typography.Fonts.bodyBold,
    fontSize: Typography.fontSize.xs,
    color: Colors.textPrimary,
  },
  txDateText: {
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: 10,
    color: Colors.textTertiary,
    marginTop: 1,
  },
  statusPill: {
    paddingHorizontal: Spacing[2.5],
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  statusCompleted: { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' },
  statusProcessing: { backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' },
  statusPending: { backgroundColor: '#FFFBEB', borderColor: '#FDE68A' },
  statusFailed: { backgroundColor: '#FEF2F2', borderColor: '#FECACA' },
  statusPillText: {
    fontFamily: Typography.Fonts.bodyBold,
    fontSize: 9,
    letterSpacing: 0.5,
  },
  txCardBody: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  txDestRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    marginRight: Spacing[2],
  },
  txDestText: {
    fontFamily: Typography.Fonts.bodyMedium,
    fontSize: Typography.fontSize.xs,
    color: Colors.textSecondary,
    flexShrink: 1,
  },
  txAmountText: {
    fontFamily: Typography.Fonts.displayBold,
    fontSize: Typography.fontSize.sm,
    color: Colors.textPrimary,
  },
  txNotesBox: {
    marginTop: Spacing[2],
    paddingTop: Spacing[2],
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  txNotesText: {
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: 11,
    color: Colors.textTertiary,
  },
  emptyHistoryBox: {
    alignItems: 'center',
    paddingVertical: Spacing[6],
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    marginBottom: Spacing[4],
    gap: 4,
  },
  emptyHistoryTitle: {
    fontFamily: Typography.Fonts.bodyBold,
    fontSize: Typography.fontSize.sm,
    color: Colors.textPrimary,
    marginTop: Spacing[1],
  },
  emptyHistorySub: {
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: Typography.fontSize.xs,
    color: Colors.textTertiary,
    textAlign: 'center',
    paddingHorizontal: Spacing[4],
  },

  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing[2.5],
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    padding: Spacing[4],
    borderWidth: 1,
    borderColor: Colors.borderLight,
    marginTop: Spacing[2],
  },
  infoText: {
    flex: 1,
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: Typography.fontSize.xs,
    color: Colors.textSecondary,
    lineHeight: 18,
  },

  // Modal styles
  modalOverlay: { flex: 1, justifyContent: 'flex-end' },
  modalBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.5)' },
  modalSheet: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: Spacing[5],
    paddingTop: Spacing[3],
  },
  grabber: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.borderLight,
    alignSelf: 'center',
    marginBottom: Spacing[3],
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: Spacing[3],
  },
  modalTitle: {
    fontFamily: Typography.Fonts.displayBold,
    fontSize: Typography.fontSize.xl,
    color: Colors.textPrimary,
  },
  modalSub: {
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: Typography.fontSize.xs,
    color: Colors.textTertiary,
    marginTop: 2,
  },
  modalErrorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEF2F2',
    borderRadius: BorderRadius.lg,
    padding: Spacing[2.5],
    marginBottom: Spacing[3],
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  modalErrorText: {
    fontFamily: Typography.Fonts.bodyMedium,
    fontSize: Typography.fontSize.xs,
    color: '#DC2626',
    flex: 1,
  },
  modalBalancePill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.primaryLight,
    borderRadius: BorderRadius.xl,
    padding: Spacing[4],
    marginBottom: Spacing[4],
  },
  modalBalanceLabel: {
    fontFamily: Typography.Fonts.bodyBold,
    fontSize: 9,
    color: Colors.primary,
    letterSpacing: 0.8,
  },
  modalBalanceValue: {
    fontFamily: Typography.Fonts.displayBold,
    fontSize: Typography.fontSize.xl,
    color: Colors.textPrimary,
    marginTop: 2,
  },
  modalBalanceIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fieldWrap: { marginBottom: Spacing[3] },
  fieldLabel: {
    fontFamily: Typography.Fonts.bodyMedium,
    fontSize: Typography.fontSize.xs,
    color: Colors.textSecondary,
    marginBottom: Spacing[1.5],
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.pageBg,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    paddingHorizontal: Spacing[3],
    height: 48,
  },
  prefixText: {
    fontFamily: Typography.Fonts.bodyBold,
    fontSize: Typography.fontSize.base,
    color: Colors.textPrimary,
    marginRight: 6,
  },
  input: {
    flex: 1,
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: Typography.fontSize.sm,
    color: Colors.textPrimary,
  },
  quickChipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[1.5],
    marginTop: Spacing[2],
  },
  quickChip: {
    paddingHorizontal: Spacing[2.5],
    paddingVertical: 5,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.pageBg,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  quickChipMax: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  quickChipText: {
    fontFamily: Typography.Fonts.bodySemiBold,
    fontSize: 11,
    color: Colors.textSecondary,
  },
  noDestText: {
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: Typography.fontSize.xs,
    color: '#DC2626',
  },
  destOptionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.pageBg,
    borderRadius: BorderRadius.xl,
    padding: Spacing[3],
    borderWidth: 1.5,
    borderColor: Colors.borderLight,
    marginBottom: Spacing[2],
  },
  destOptionCardActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  destLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2.5],
    flex: 1,
  },
  destIconBox: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  destIconBoxActive: {
    backgroundColor: '#fff',
  },
  destLabelText: {
    fontFamily: Typography.Fonts.bodyBold,
    fontSize: Typography.fontSize.xs,
    color: Colors.textPrimary,
  },
  destDetailText: {
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: 10,
    color: Colors.textTertiary,
  },
  checkCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSubmitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing[2],
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.xl,
    paddingVertical: Spacing[4],
    marginTop: Spacing[2],
  },
  modalSubmitBtnDisabled: { opacity: 0.5 },
  modalSubmitText: {
    fontFamily: Typography.Fonts.bodyBold,
    fontSize: Typography.fontSize.sm,
    color: '#fff',
  },
});
