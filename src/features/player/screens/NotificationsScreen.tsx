import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import type { PlayerHomeScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon, IconName } from '../../../components/ui/Icon';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { SectionLabel } from '../../../components/ui/SectionLabel';
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';
import { Button } from '../../../components/ui/Button';
import { DataService } from '../../../services/data.service';
import type { Notification as NotifModel } from '../../../types/models';

function timeLabel(createdAt: Date | string): string {
  const diff = Date.now() - new Date(createdAt).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

type Props = PlayerHomeScreenProps<'Notifications'>;

type FilterTab = 'all' | 'unread';

const META: Record<string, { icon: IconName; color: string; bg: string }> = {
  booking:           { icon: 'checkmark-circle', color: Colors.success, bg: Colors.successLight },
  payment:           { icon: 'time',             color: Colors.warning, bg: Colors.warningLight },
  review:            { icon: 'star',             color: Colors.warning, bg: Colors.warningLight },
  system:            { icon: 'megaphone',        color: Colors.primary, bg: Colors.primaryLight },
  booking_confirmed: { icon: 'checkmark-circle', color: Colors.success, bg: Colors.successLight },
  booking_cancelled: { icon: 'close-circle',     color: Colors.error,   bg: Colors.errorLight },
  payment_expiry:    { icon: 'time',             color: Colors.warning, bg: Colors.warningLight },
  friend_request:    { icon: 'person-add',       color: Colors.info,    bg: Colors.infoLight },
  match_invite:      { icon: 'football',         color: Colors.primary, bg: Colors.primaryLight },
  owner_approved:    { icon: 'shield-checkmark', color: Colors.success, bg: Colors.successLight },
  review_reminder:   { icon: 'star',             color: Colors.warning, bg: Colors.warningLight },
  broadcast:         { icon: 'megaphone',        color: Colors.primary, bg: Colors.primaryLight },
};

const DEFAULT_META: { icon: IconName; color: string; bg: string } = {
  icon: 'notifications',
  color: Colors.primary,
  bg: Colors.primaryLight,
};

export default function NotificationsScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [items, setItems] = useState<NotifModel[]>([]);
  const [tab, setTab] = useState<FilterTab>('all');

  const fetchNotifs = useCallback(async () => {
    try {
      const data = await DataService.getNotifications();
      setItems(data ?? []);
    } catch {
      // Fallback
    }
  }, []);

  useEffect(() => {
    fetchNotifs().finally(() => setLoading(false));
  }, [fetchNotifs]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchNotifs();
    setRefreshing(false);
  }, [fetchNotifs]);

  const markRead = (id: string) => {
    setItems((list) => list.map((n) => (n.notifId === id ? { ...n, isRead: true } : n)));
  };

  const markAll = () => {
    DataService.markNotificationsRead().catch(() => {});
    setItems((list) => list.map((n) => ({ ...n, isRead: true })));
  };

  const handleNotificationPress = (notif: NotifModel) => {
    markRead(notif.notifId);

    // Deep-link based on notification type
    const t = notif.type;
    if (
      t === 'booking_confirmed' ||
      t === 'booking_cancelled' ||
      t === 'payment_expiry' ||
      t === 'review_reminder'
    ) {
      (navigation.getParent() as any)?.navigate('BookingsTab');
    } else if (t === 'match_invite' || t === 'broadcast' || t === 'owner_approved') {
      (navigation.getParent() as any)?.navigate('HomeTab');
    } else if (t === 'friend_request') {
      (navigation.getParent() as any)?.navigate('ProfileTab');
    }
  };

  const unreadCount = useMemo(() => items.filter((n) => !n.isRead).length, [items]);

  const displayedItems = useMemo(() => {
    if (tab === 'unread') {
      return items.filter((n) => !n.isRead);
    }
    return items;
  }, [items, tab]);

  const unreadList = useMemo(() => displayedItems.filter((n) => !n.isRead), [displayedItems]);
  const earlierList = useMemo(() => displayedItems.filter((n) => n.isRead), [displayedItems]);

  return (
    <View style={styles.screen}>
      {/* ── Ambient Sports Header Glow ── */}
      <LinearGradient
        colors={['rgba(26, 107, 58, 0.14)', 'transparent']}
        style={[styles.ambientHeaderGlow, { height: insets.top + 90 }]}
        pointerEvents="none"
      />

      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader
          title="Notifications"
          onBack={() => navigation.goBack()}
          rightElement={
            unreadCount > 0 ? (
              <TouchableOpacity onPress={markAll} hitSlop={hit}>
                <Text numberOfLines={1} style={styles.markAll}>Mark all read</Text>
              </TouchableOpacity>
            ) : undefined
          }
        />
      </View>

      {/* ── Quick Filter Tabs (All / Unread) ── */}
      <View style={styles.tabStrip}>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => setTab('all')}
          style={[styles.tabChip, tab === 'all' && styles.tabChipActive]}
        >
          <Text style={[styles.tabChipText, tab === 'all' && styles.tabChipTextActive]}>
            All ({items.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => setTab('unread')}
          style={[styles.tabChip, tab === 'unread' && styles.tabChipActive]}
        >
          <Text style={[styles.tabChipText, tab === 'unread' && styles.tabChipTextActive]}>
            Unread {unreadCount > 0 ? `(${unreadCount})` : ''}
          </Text>
          {unreadCount > 0 && tab !== 'unread' && <View style={styles.unreadCounterDot} />}
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.contentContainer}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[Colors.primary]}
            tintColor={Colors.primary}
          />
        }
      >
        {loading ? (
          <LoadingSpinner message="Loading updates..." style={{ paddingVertical: Spacing[12] }} />
        ) : displayedItems.length === 0 ? (
          <View style={styles.empty}>
            <View style={styles.emptyIconCircle}>
              <Icon name="notifications-off-outline" size={36} color={Colors.textTertiary} />
            </View>
            <Text style={styles.emptyTitle}>
              {tab === 'unread' ? 'No unread notifications' : "You're all caught up!"}
            </Text>
            <Text style={styles.emptyText}>
              {tab === 'unread'
                ? 'Check the All tab to review your past activity.'
                : 'Match bookings, invites, and turf updates will appear here.'}
            </Text>
            <Button
              label="Explore Grounds"
              onPress={() => (navigation.getParent() as any)?.navigate('HomeTab')}
              size="md"
              style={{ marginTop: Spacing[4] }}
            />
          </View>
        ) : (
          <>
            {unreadList.length > 0 && (
              <>
                <SectionLabel style={styles.label}>New</SectionLabel>
                {unreadList.map((n, idx) => (
                  <NotifCard
                    key={n.notifId || `unread-${idx}`}
                    notif={n}
                    onPress={() => handleNotificationPress(n)}
                  />
                ))}
              </>
            )}

            {earlierList.length > 0 && (
              <>
                <SectionLabel
                  style={StyleSheet.flatten([styles.label, unreadList.length > 0 && styles.labelGap])}
                >
                  Earlier
                </SectionLabel>
                {earlierList.map((n, idx) => (
                  <NotifCard
                    key={n.notifId || `earlier-${idx}`}
                    notif={n}
                    onPress={() => handleNotificationPress(n)}
                  />
                ))}
              </>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

function NotifCard({ notif, onPress }: { notif: NotifModel; onPress: () => void }) {
  const m = META[notif.type] ?? DEFAULT_META;

  return (
    <TouchableOpacity
      activeOpacity={0.88}
      onPress={onPress}
      style={[styles.card, !notif.isRead && styles.cardUnread]}
    >
      <View style={[styles.iconChip, { backgroundColor: m.bg }]}>
        <Icon name={m.icon} size={20} color={m.color} />
      </View>

      <View style={{ flex: 1 }}>
        <View style={styles.cardHeaderRow}>
          <Text style={styles.cardTitle} numberOfLines={1}>
            {notif.title}
          </Text>
          <Text style={styles.time}>{timeLabel(notif.createdAt)}</Text>
        </View>

        <Text style={styles.body} numberOfLines={2}>
          {notif.body}
        </Text>
      </View>

      {!notif.isRead && <View style={styles.unreadDot} />}
      <Icon name="chevron-forward" size={14} color={Colors.textTertiary} style={styles.chevron} />
    </TouchableOpacity>
  );
}

const hit = { top: 8, bottom: 8, left: 8, right: 8 };

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.pageBg,
  },
  ambientHeaderGlow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  markAll: {
    fontFamily: Typography.Fonts.bodyBold,
    fontSize: Typography.fontSize.sm,
    color: Colors.primary,
  },

  // ── Tab Strip ──
  tabStrip: {
    flexDirection: 'row',
    paddingHorizontal: Spacing[5],
    paddingVertical: Spacing[2],
    gap: Spacing[2],
  },
  tabChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.sectionBg,
  },
  tabChipActive: {
    backgroundColor: Colors.primaryLight,
  },
  tabChipText: {
    fontFamily: Typography.Fonts.bodySemiBold,
    fontSize: Typography.fontSize.xs,
    color: Colors.textSecondary,
  },
  tabChipTextActive: {
    fontFamily: Typography.Fonts.bodyBold,
    color: Colors.primary,
  },
  unreadCounterDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.primary,
  },

  contentContainer: {
    padding: Spacing[5],
    paddingBottom: Spacing[10],
  },

  label: {
    marginBottom: Spacing[2.5],
  },
  labelGap: {
    marginTop: Spacing[5],
  },

  // ── Notification Card ──
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[3],
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    padding: 14,
    marginBottom: Spacing[3],
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 1,
  },
  cardUnread: {
    backgroundColor: Colors.white,
    borderColor: Colors.primaryLight,
    borderLeftWidth: 3.5,
    borderLeftColor: Colors.primary,
  },
  iconChip: {
    width: 42,
    height: 42,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing[2],
  },
  cardTitle: {
    fontFamily: Typography.Fonts.bodyBold,
    fontSize: Typography.fontSize.base,
    color: Colors.textPrimary,
    flex: 1,
  },
  body: {
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: Typography.fontSize.sm,
    color: Colors.textSecondary,
    lineHeight: 18,
    marginTop: 2,
  },
  time: {
    fontFamily: Typography.Fonts.bodyMedium,
    fontSize: Typography.fontSize.xs,
    color: Colors.textTertiary,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.primary,
  },
  chevron: {
    marginLeft: 2,
  },

  // ── Empty State ──
  empty: {
    alignItems: 'center',
    paddingTop: Spacing[12],
    paddingHorizontal: Spacing[6],
    gap: Spacing[2],
  },
  emptyIconCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: Colors.sectionBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing[2],
  },
  emptyTitle: {
    fontFamily: Typography.Fonts.displayBold,
    fontSize: Typography.fontSize.lg,
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  emptyText: {
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: Typography.fontSize.sm,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
  },
});
