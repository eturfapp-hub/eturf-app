import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { Avatar } from '../../../components/ui/Avatar';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';
import { DataService } from '../../../services/data.service';
import { ErrorState } from '../../../components/shared/ErrorState';
import { errorMessage } from '../../../utils/errors';
import type { Friend } from '../../../types/models';

const STATUS: Record<Friend['status'], { color: string; label: string }> = {
  online:  { color: Colors.success, label: 'Online' },
  in_game: { color: Colors.warning, label: 'In a game' },
  offline: { color: Colors.textTertiary, label: 'Offline' },
};

export default function FriendsScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const [loading, setLoading] = useState(true);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadFriends = () => {
    setLoadError(null);
    DataService.getFriends()
      .then(setFriends)
      .catch((e) => setLoadError(errorMessage(e, 'Could not load your friends.')))
      .finally(() => setLoading(false));
  };
  useEffect(loadFriends, []);

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader title="My Friends" onBack={() => navigation.goBack()} rightIcon="person-add-outline" />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: Spacing[5], paddingBottom: Spacing[10] }}>
        <View style={styles.searchBar}>
          <Icon name="search" size={18} color={Colors.textTertiary} />
          <Text style={styles.searchPlaceholder}>Search friends</Text>
        </View>

        <View style={styles.statRow}>
          <View style={styles.statBox}><Text style={styles.statNum}>{friends.length}</Text><Text style={styles.statLabel}>Friends</Text></View>
          <View style={styles.statBox}><Text style={styles.statNum}>{friends.filter((f) => f.status !== 'offline').length}</Text><Text style={styles.statLabel}>Online now</Text></View>
        </View>

        {loading ? (
          <LoadingSpinner message="Loading friends..." style={{ paddingVertical: Spacing[10] }} />
        ) : loadError ? (
          <ErrorState message={loadError} onRetry={() => { setLoading(true); loadFriends(); }} />
        ) : (
          <View style={styles.list}>
            {friends.map((f) => (
              <View key={f.uid ?? (f as any)._id} style={styles.row}>
                <View>
                  <Avatar name={f.name} size={48} />
                  <View style={[styles.statusDot, { backgroundColor: STATUS[f.status].color }]} />
                </View>
                <View style={{ flex: 1, marginLeft: Spacing[3] }}>
                  <Text style={styles.friendName}>{f.name}</Text>
                  <Text style={styles.friendStatus}>{f.lastSeen}</Text>
                </View>
                <TouchableOpacity style={styles.inviteBtn}>
                  <Text style={styles.inviteText}>Invite</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  searchBar: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2], backgroundColor: Colors.card, borderRadius: BorderRadius.xl, paddingHorizontal: Spacing[4], height: 50, marginBottom: Spacing[4] },
  searchPlaceholder: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.base, color: Colors.textTertiary },

  statRow: { flexDirection: 'row', gap: Spacing[3], marginBottom: Spacing[5] },
  statBox: { flex: 1, backgroundColor: Colors.card, borderRadius: BorderRadius.xl, padding: Spacing[4] },
  statNum: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['2xl'], color: Colors.primary },
  statLabel: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, marginTop: 2 },

  list: { backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], padding: Spacing[2] },
  row: { flexDirection: 'row', alignItems: 'center', padding: Spacing[3] },
  statusDot: { position: 'absolute', bottom: 0, right: 0, width: 14, height: 14, borderRadius: 7, borderWidth: 2.5, borderColor: Colors.card },
  friendName: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  friendStatus: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, marginTop: 1 },
  inviteBtn: { backgroundColor: Colors.primaryLight, borderRadius: BorderRadius.full, paddingHorizontal: Spacing[4], paddingVertical: Spacing[2] },
  inviteText: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.primary },
});
