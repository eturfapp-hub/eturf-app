import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { PlayerHomeScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon, IconName } from '../../../components/ui/Icon';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { SectionLabel } from '../../../components/ui/SectionLabel';
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';
import { DataService } from '../../../services/data.service';
import type { Notification as NotifModel } from '../../../types/models';

function timeLabel(createdAt: Date | string): string {
  const diff = Date.now() - new Date(createdAt).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

type Props = PlayerHomeScreenProps<'Notifications'>;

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
  const [items, setItems] = useState<NotifModel[]>([]);

  useEffect(() => {
    DataService.getNotifications()
      .then(setItems)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const markRead = (id: string) => setItems((list) => list.map((n) => (n.notifId === id ? { ...n, isRead: true } : n)));
  const markAll = () => {
    DataService.markNotificationsRead().catch(() => {});
    setItems((list) => list.map((n) => ({ ...n, isRead: true })));
  };

  const unread = items.filter((n) => !n.isRead);
  const earlier = items.filter((n) => n.isRead);

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader
          title="Notifications"
          onBack={() => navigation.goBack()}
          rightElement={
            unread.length > 0 ? (
              <TouchableOpacity onPress={markAll} hitSlop={hit}>
                <Text numberOfLines={1} style={styles.markAll}>Mark all read</Text>
              </TouchableOpacity>
            ) : undefined
          }
        />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: Spacing[5], paddingBottom: Spacing[10] }}>
        {loading ? (
          <LoadingSpinner message="Loading notifications..." style={{ paddingVertical: Spacing[12] }} />
        ) : items.length === 0 ? (
          <View style={styles.empty}>
            <View style={styles.emptyIcon}><Icon name="notifications-off-outline" size={32} color={Colors.textTertiary} /></View>
            <Text style={styles.emptyTitle}>You're all caught up</Text>
            <Text style={styles.emptyText}>New activity will show up here.</Text>
          </View>
        ) : (
          <>
            {unread.length > 0 && (
              <>
                <SectionLabel style={styles.label}>New</SectionLabel>
                {unread.map((n, idx) => (
                  <NotifRow key={n.notifId || `unread-${idx}`} notif={n} onPress={() => markRead(n.notifId)} />
                ))}
              </>
            )}
            {earlier.length > 0 && (
              <>
                <SectionLabel style={StyleSheet.flatten([styles.label, unread.length > 0 && styles.labelGap])}>Earlier</SectionLabel>
                {earlier.map((n, idx) => (
                  <NotifRow key={n.notifId || `earlier-${idx}`} notif={n} onPress={() => {}} />
                ))}
              </>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

function NotifRow({ notif, onPress }: { notif: NotifModel; onPress: () => void }) {
  const m = META[notif.type] ?? DEFAULT_META;
  return (
    <TouchableOpacity activeOpacity={0.8} onPress={onPress} style={[styles.row, !notif.isRead && styles.rowUnread]}>
      <View style={[styles.iconChip, { backgroundColor: m.bg }]}>
        <Icon name={m.icon} size={20} color={m.color} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.title}>{notif.title}</Text>
        <Text style={styles.body} numberOfLines={2}>{notif.body}</Text>
        <Text style={styles.time}>{timeLabel(notif.createdAt)}</Text>
      </View>
      {!notif.isRead && <View style={styles.dot} />}
    </TouchableOpacity>
  );
}

const hit = { top: 8, bottom: 8, left: 8, right: 8 };

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },
  markAll: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.primary },

  label: { marginBottom: Spacing[3] },
  labelGap: { marginTop: Spacing[5] },

  row: { flexDirection: 'row', gap: Spacing[3], backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], padding: Spacing[4], marginBottom: Spacing[3] },
  rowUnread: { backgroundColor: Colors.surfaceAlt },
  iconChip: { width: 44, height: 44, borderRadius: BorderRadius.lg, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  body: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, lineHeight: 19, marginTop: 2 },
  time: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.xs, color: Colors.textTertiary, marginTop: Spacing[2] },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: Colors.primary, marginTop: 6 },

  empty: { alignItems: 'center', paddingTop: Spacing[16], gap: Spacing[2] },
  emptyIcon: { width: 80, height: 80, borderRadius: 40, backgroundColor: Colors.sectionBg, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing[2] },
  emptyTitle: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.lg, color: Colors.textPrimary },
  emptyText: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.base, color: Colors.textSecondary },
});
