import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { PlayerProfileScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Button } from '../../../components/ui/Button';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { ErrorState } from '../../../components/shared/ErrorState';
import { useAuthStore } from '../../../store/authStore';
import { DataService } from '../../../services/data.service';
import { mapBackendUser } from '../../../services/auth.service';
import { errorMessage } from '../../../utils/errors';

type Props = PlayerProfileScreenProps<'StaffInvitations'>;

interface Invitation {
  assignmentId: string;
  venue: { _id: string; name: string; address?: string } | null;
  invitedBy: { name: string } | null;
  permissions: string[];
  invitedAt?: string;
}

const PERMISSION_LABELS: Record<string, string> = {
  manage_profile: 'Edit venue details and photos',
  manage_pitches: 'Manage pitches',
  request_pricing: 'Request price changes',
  view_financials: 'View earnings and payout information',
  manage_reviews: 'Respond to reviews',
};

/**
 * Staff invitations (ET-040 / ET-095). Being invited changes nothing about an account: the invitee
 * accepts or declines here. Accepting switches the account to the staff role, which opens the owner panel.
 */
export default function StaffInvitationsScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { setUser } = useAuthStore();
  const [invitations, setInvitations] = useState<Invitation[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      setInvitations(await DataService.getStaffInvitations());
    } catch (e) {
      setLoadError(errorMessage(e, 'Could not load your invitations.'));
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const accept = async (inv: Invitation) => {
    setBusyId(inv.assignmentId);
    try {
      await DataService.acceptStaffInvitation(inv.assignmentId);
    } catch (e) {
      setBusyId(null);
      Alert.alert('Could not accept the invitation', errorMessage(e));
      load();
      return;
    }
    // The server has switched the role; refresh the profile so the app opens the staff panel.
    try {
      // setUser derives the active panel from the role, so the navigator switches to the staff panel.
      setUser(mapBackendUser(await DataService.getCurrentUser()));
    } catch {
      Alert.alert('Invitation accepted', 'Close and reopen the app to start using the staff panel.');
    } finally {
      setBusyId(null);
    }
  };

  const decline = (inv: Invitation) => {
    Alert.alert('Decline invitation?', `You will not be added to ${inv.venue?.name ?? 'this venue'}.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Decline', style: 'destructive',
        onPress: async () => {
          setBusyId(inv.assignmentId);
          try {
            await DataService.declineStaffInvitation(inv.assignmentId);
            setInvitations((list) => (list ?? []).filter((i) => i.assignmentId !== inv.assignmentId));
          } catch (e) {
            Alert.alert('Could not decline the invitation', errorMessage(e));
            load();
          } finally {
            setBusyId(null);
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader title="Staff Invitations" onBack={() => navigation.goBack()} />
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        {loadError ? (
          <ErrorState message={loadError} onRetry={load} />
        ) : invitations === null ? (
          <ActivityIndicator color={Colors.primary} style={{ marginTop: Spacing[10] }} />
        ) : invitations.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No pending invitations</Text>
            <Text style={styles.emptyText}>When a venue owner invites you to join their staff, the invitation will show up here.</Text>
          </View>
        ) : (
          invitations.map((inv) => (
            <View key={inv.assignmentId} style={styles.card}>
              <Text style={styles.venue}>{inv.venue?.name ?? 'A venue'}</Text>
              {inv.venue?.address ? <Text style={styles.sub}>{inv.venue.address}</Text> : null}
              <Text style={styles.sub}>Invited by {inv.invitedBy?.name ?? 'the venue owner'}</Text>
              <Text style={styles.permTitle}>You would be able to:</Text>
              {inv.permissions.length === 0
                ? <Text style={styles.perm}>• View bookings and manage slots</Text>
                : inv.permissions.map((p) => <Text key={p} style={styles.perm}>• {PERMISSION_LABELS[p] ?? p}</Text>)}
              <Text style={styles.note}>Accepting switches your account to the staff panel for this venue.</Text>
              <View style={styles.actions}>
                <View style={{ flex: 1 }}>
                  <Button label="Decline" variant="outline" onPress={() => decline(inv)} disabled={busyId !== null} />
                </View>
                <View style={{ flex: 1 }}>
                  <Button label="Accept" onPress={() => accept(inv)} loading={busyId === inv.assignmentId} disabled={busyId !== null} />
                </View>
              </View>
            </View>
          ))
        )}
        <View style={{ height: insets.bottom + Spacing[6] }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },
  content: { padding: Spacing[5] },
  card: { backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], padding: Spacing[4], marginBottom: Spacing[4], shadowColor: Colors.textPrimary, shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.04, shadowRadius: 12, elevation: 2 },
  venue: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.lg, color: Colors.textPrimary },
  sub: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, marginTop: 2 },
  permTitle: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.textPrimary, marginTop: Spacing[3], marginBottom: Spacing[1] },
  perm: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, marginTop: 2 },
  note: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.textTertiary, marginTop: Spacing[3] },
  actions: { flexDirection: 'row', gap: Spacing[3], marginTop: Spacing[4] },
  empty: { alignItems: 'center', paddingVertical: Spacing[10], paddingHorizontal: Spacing[4] },
  emptyTitle: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.lg, color: Colors.textPrimary, marginBottom: Spacing[2] },
  emptyText: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, textAlign: 'center', lineHeight: 20 },
});
