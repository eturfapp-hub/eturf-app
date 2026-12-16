import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, Alert, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { Avatar } from '../../../components/ui/Avatar';
import { Button } from '../../../components/ui/Button';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';
import { DataService } from '../../../services/data.service';
import { ErrorState } from '../../../components/shared/ErrorState';
import { errorMessage } from '../../../utils/errors';
import { isReferralCode, lastActiveLabel, normaliseReferralCode } from '../../../utils/friends';
import type { Friend, FriendLookup, FriendRequest } from '../../../types/models';

/** My Friends: find a player by their referral code, answer requests, and see who you play with. */
export default function FriendsScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [requests, setRequests] = useState<FriendRequest[]>([]);

  const [code, setCode] = useState('');
  const [searching, setSearching] = useState(false);
  const [found, setFound] = useState<FriendLookup | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoadError(null);
    return Promise.all([DataService.getFriends(), DataService.getFriendRequests()])
      .then(([f, r]) => { setFriends(f ?? []); setRequests(r ?? []); })
      .catch((e) => setLoadError(errorMessage(e, 'Could not load your friends.')))
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => { load(); }, [load]);

  const find = async () => {
    const normalised = normaliseReferralCode(code);
    setFound(null);
    if (!isReferralCode(normalised)) {
      setLookupError('Enter a code like PITCH-AB3D-7K.');
      return;
    }
    setCode(normalised);
    setLookupError(null);
    setSearching(true);
    try {
      setFound(await DataService.lookupFriendByCode(normalised));
    } catch (e) {
      setLookupError(errorMessage(e, 'Could not look that code up. Please try again.'));
    } finally {
      setSearching(false);
    }
  };

  /** Runs one action on one row, then refreshes the lists. Errors are shown, never swallowed. */
  const run = async (id: string, action: () => Promise<unknown>, failure: string, after?: () => void) => {
    if (busyId) return;
    setBusyId(id);
    try {
      await action();
      after?.();
      await load();
    } catch (e) {
      Alert.alert('Could not do that', errorMessage(e, failure));
    } finally {
      setBusyId(null);
    }
  };

  const sendRequest = (f: FriendLookup) =>
    run(f.user._id, () => DataService.sendFriendRequest(f.user._id), 'Could not send the request.',
      () => setFound({ ...f, relationship: 'request_sent' }));

  const accept = (r: FriendRequest) =>
    run(r.friendshipId, () => DataService.acceptFriendRequest(r.friendshipId), 'Could not accept the request.',
      () => setFound((cur) => (cur && cur.friendshipId === r.friendshipId ? { ...cur, relationship: 'friends' } : cur)));

  const decline = (r: FriendRequest) =>
    run(r.friendshipId, () => DataService.declineFriendRequest(r.friendshipId), 'Could not decline the request.',
      () => setFound((cur) => (cur && cur.friendshipId === r.friendshipId ? { ...cur, relationship: 'none', friendshipId: undefined } : cur)));

  const confirmRemove = (title: string, message: string, confirmLabel: string, id: string, friendshipId: string, failure: string) =>
    Alert.alert(title, message, [
      { text: 'Keep', style: 'cancel' },
      {
        text: confirmLabel, style: 'destructive',
        onPress: () => run(id, () => DataService.removeFriend(friendshipId), failure,
          () => setFound((cur) => (cur && cur.friendshipId === friendshipId ? { ...cur, relationship: 'none', friendshipId: undefined } : cur))),
      },
    ]);

  const incoming = requests.filter((r) => r.direction === 'received' && r.user);
  const outgoing = requests.filter((r) => r.direction === 'sent' && r.user);

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader title="My Friends" onBack={() => navigation.goBack()} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: Spacing[5], paddingBottom: Spacing[10] }}>
        {/* Add a friend */}
        <Text style={styles.sectionTitle}>Add a friend</Text>
        <View style={styles.card}>
          <Text style={styles.hint}>Ask your friend for their referral code. It is on their Referral Code screen.</Text>
          <View style={styles.codeRow}>
            <TextInput
              accessibilityLabel="Friend's referral code"
              style={styles.codeInput}
              value={code}
              onChangeText={(t) => { setCode(t); setLookupError(null); }}
              onSubmitEditing={find}
              placeholder="PITCH-AB3D-7K"
              placeholderTextColor={Colors.textTertiary}
              autoCapitalize="characters"
              autoCorrect={false}
              returnKeyType="search"
              maxLength={20}
            />
            <Button label="Find" onPress={find} loading={searching} fullWidth={false} size="md" />
          </View>
          {lookupError ? <Text style={styles.error} accessibilityLiveRegion="polite">{lookupError}</Text> : null}

          {found && (
            <View style={styles.foundRow}>
              <Avatar name={found.user.name} uri={found.user.profilePhoto} size={48} />
              <View style={styles.grow}>
                <Text style={styles.name}>{found.user.name}</Text>
                {found.user.city ? <Text style={styles.sub}>{found.user.city}</Text> : null}
              </View>
              {found.relationship === 'none' && (
                <Button label="Send request" onPress={() => sendRequest(found)} loading={busyId === found.user._id} fullWidth={false} size="sm" />
              )}
              {found.relationship === 'request_sent' && <Text style={styles.status}>Request sent</Text>}
              {found.relationship === 'friends' && <Text style={styles.status}>Already friends</Text>}
              {found.relationship === 'request_received' && found.friendshipId && (
                <Button label="Accept" onPress={() => accept({ friendshipId: found.friendshipId!, direction: 'received', user: found.user })} loading={busyId === found.friendshipId} fullWidth={false} size="sm" />
              )}
            </View>
          )}
        </View>

        {loading ? (
          <LoadingSpinner message="Loading friends..." style={{ paddingVertical: Spacing[10] }} />
        ) : loadError ? (
          <ErrorState message={loadError} onRetry={() => { setLoading(true); load(); }} />
        ) : (
          <>
            {incoming.length > 0 && (
              <>
                <Text style={styles.sectionTitle}>Requests for you ({incoming.length})</Text>
                <View style={styles.list}>
                  {incoming.map((r) => (
                    <View key={r.friendshipId} style={styles.row}>
                      <Avatar name={r.user!.name} uri={r.user!.profilePhoto} size={44} />
                      <View style={styles.grow}>
                        <Text style={styles.name}>{r.user!.name}</Text>
                        {r.user!.city ? <Text style={styles.sub}>{r.user!.city}</Text> : null}
                      </View>
                      <TouchableOpacity
                        style={styles.ghostBtn}
                        onPress={() => decline(r)}
                        disabled={busyId === r.friendshipId}
                        accessibilityRole="button"
                        accessibilityLabel={`Decline request from ${r.user!.name}`}
                      >
                        <Text style={styles.ghostText}>Decline</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.primaryBtn}
                        onPress={() => accept(r)}
                        disabled={busyId === r.friendshipId}
                        accessibilityRole="button"
                        accessibilityLabel={`Accept request from ${r.user!.name}`}
                      >
                        <Text style={styles.primaryText}>Accept</Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              </>
            )}

            {outgoing.length > 0 && (
              <>
                <Text style={styles.sectionTitle}>Waiting for a reply ({outgoing.length})</Text>
                <View style={styles.list}>
                  {outgoing.map((r) => (
                    <View key={r.friendshipId} style={styles.row}>
                      <Avatar name={r.user!.name} uri={r.user!.profilePhoto} size={44} />
                      <View style={styles.grow}>
                        <Text style={styles.name}>{r.user!.name}</Text>
                        <Text style={styles.sub}>Request sent</Text>
                      </View>
                      <TouchableOpacity
                        style={styles.ghostBtn}
                        onPress={() => confirmRemove('Cancel request?', `Cancel your request to ${r.user!.name}?`, 'Cancel request', r.friendshipId, r.friendshipId, 'Could not cancel the request.')}
                        disabled={busyId === r.friendshipId}
                        accessibilityRole="button"
                        accessibilityLabel={`Cancel request to ${r.user!.name}`}
                      >
                        <Text style={styles.ghostText}>Cancel</Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              </>
            )}

            <Text style={styles.sectionTitle}>Friends ({friends.length})</Text>
            {friends.length === 0 ? (
              <View style={styles.card}>
                <Text style={styles.empty}>No friends yet. Find someone with their referral code above.</Text>
              </View>
            ) : (
              <View style={styles.list}>
                {friends.map((f) => (
                  <View key={f._id} style={styles.row}>
                    <Avatar name={f.name} uri={f.profilePhoto} size={48} />
                    <View style={styles.grow}>
                      <Text style={styles.name}>{f.name}</Text>
                      <Text style={styles.sub}>{[f.city, lastActiveLabel(f.lastSeen)].filter(Boolean).join(' · ')}</Text>
                    </View>
                    <TouchableOpacity
                      style={styles.iconBtn}
                      onPress={() => confirmRemove('Remove friend?', `Remove ${f.name} from your friends?`, 'Remove', f.friendshipId, f.friendshipId, 'Could not remove this friend.')}
                      disabled={busyId === f.friendshipId}
                      accessibilityRole="button"
                      accessibilityLabel={`Remove ${f.name} from friends`}
                    >
                      <Icon name="person-remove-outline" size={20} color={Colors.textSecondary} />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },
  sectionTitle: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary, marginTop: Spacing[5], marginBottom: Spacing[2] },
  card: { backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], padding: Spacing[4] },
  hint: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, marginBottom: Spacing[3] },
  codeRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2] },
  codeInput: { flex: 1, minHeight: 48, borderWidth: 1, borderColor: Colors.borderInput, borderRadius: BorderRadius.xl, paddingHorizontal: Spacing[4], fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.base, color: Colors.textPrimary, backgroundColor: Colors.card },
  error: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.sm, color: Colors.error, marginTop: Spacing[2] },
  foundRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing[3], marginTop: Spacing[4], paddingTop: Spacing[4], borderTopWidth: 1, borderTopColor: Colors.borderLight },
  grow: { flex: 1 },
  list: { backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], padding: Spacing[2] },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing[3], padding: Spacing[3] },
  name: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  sub: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, marginTop: 1 },
  status: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.success },
  empty: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.base, color: Colors.textSecondary },
  primaryBtn: { minHeight: 40, justifyContent: 'center', backgroundColor: Colors.primaryLight, borderRadius: BorderRadius.full, paddingHorizontal: Spacing[4] },
  primaryText: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.primary },
  ghostBtn: { minHeight: 40, justifyContent: 'center', paddingHorizontal: Spacing[3] },
  ghostText: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.sm, color: Colors.textSecondary },
  iconBtn: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});
