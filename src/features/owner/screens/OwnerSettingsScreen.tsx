import React, { useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import type { OwnerSettingsScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon, IconName } from '../../../components/ui/Icon';
import { Avatar } from '../../../components/ui/Avatar';
import { useAuthStore } from '../../../store/authStore';
import { AuthService, mapBackendUser } from '../../../services/auth.service';
import { DataService } from '../../../services/data.service';
import { useAccess } from '../../../store/staffAccessStore';

type Props = OwnerSettingsScreenProps<'OwnerSettings'>;

function SettingsRow({
  icon, label, onPress, badge, right,
}: {
  icon: IconName;
  label: string;
  onPress?: () => void;
  badge?: string;
  right?: React.ReactNode;
}) {
  return (
    <TouchableOpacity style={styles.row} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.rowIcon}>
        <Icon name={icon} size={18} color={Colors.textSecondary} />
      </View>
      <Text style={styles.rowLabel}>{label}</Text>
      {badge ? (
        <View style={styles.rowBadge}>
          <Text style={styles.rowBadgeText}>{badge}</Text>
        </View>
      ) : null}
      {right ?? <Icon name="chevron-forward" size={18} color={Colors.textTertiary} />}
    </TouchableOpacity>
  );
}

function SectionHeader({ icon, title }: { icon: IconName; title: string }) {
  return (
    <View style={styles.sectionLabel}>
      <Icon name={icon} size={14} color={Colors.primary} />
      <Text style={styles.sectionLabelText}>{title}</Text>
    </View>
  );
}

export default function OwnerSettingsScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { user, setUser } = useAuthStore();
  const setRole = useAuthStore((s) => s.setRole);
  // Staff see only what their role allows: no payouts, security, staff management, tax or business details (ET-052).
  const { isOwner, can } = useAccess();
  const [payoutBadge, setPayoutBadge] = React.useState<string | undefined>(undefined);
  const [staffBadge, setStaffBadge] = React.useState<string | undefined>(undefined);

  useFocusEffect(
    useCallback(() => {
      // Header/badge details below are cosmetic: on failure the previous values stay and the next focus retries.
      DataService.getCurrentUser().then((u) => setUser(mapBackendUser(u))).catch(() => undefined);
      if (!isOwner) return;
      DataService.getPayoutMethods()
        .then((methods: { type: string; verificationStatus: string; isDefault: boolean }[]) => {
          const bank = methods.find((m) => m.isDefault) ?? methods.find((m) => m.type === 'bank');
          if (!bank) { setPayoutBadge(undefined); return; }
          setPayoutBadge(bank.verificationStatus === 'verified' ? 'Bank Account Verified' : 'Verification Pending');
        })
        .catch(() => {});
      DataService.getStaffMembers()
        .then((members) => {
          setStaffBadge(members.length > 0 ? `${members.length} Active` : undefined);
        })
        .catch(() => {});
    }, [isOwner]),
  );

  const handleLogout = () => {
    Alert.alert('Log Out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log Out',
        style: 'destructive',
        onPress: () => { AuthService.signOut(); },
      },
    ]);
  };

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <View style={styles.topBar}>
          <Text style={styles.topBarTitle}>Owner Settings</Text>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + Spacing[10] }}>
        {/* Profile Identity (Cardless Header) */}
        <View style={styles.identity}>
          <View style={styles.avatarContainer}>
            <Avatar uri={user?.profilePhoto} name={user?.name ?? ''} size={92} ring />
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Edit profile"
              style={styles.editAvatarBtn}
              activeOpacity={0.8}
              onPress={() => navigation.navigate('OwnerEditProfile')}
            >
              <Icon name="pencil" size={13} color="#fff" />
            </TouchableOpacity>
          </View>

          <Text style={styles.profileName}>{user?.name ?? ''}</Text>

          <View style={styles.metaRow}>
            <View style={[styles.statusBadge, user?.isVerified ? styles.statusBadgeVerified : styles.statusBadgePending]}>
              <Icon
                name={user?.isVerified ? 'shield-checkmark' : 'time-outline'}
                size={12}
                color={user?.isVerified ? '#059669' : '#D97706'}
              />
              <Text style={[styles.statusBadgeText, user?.isVerified ? styles.statusTextVerified : styles.statusTextPending]}>
                {user?.isVerified ? 'Verified Partner' : 'Verification Pending'}
              </Text>
            </View>
            <View style={styles.locationPill}>
              <Icon name="location-sharp" size={12} color={Colors.primary} />
              <Text style={styles.locationText}>{user?.city || 'Dhaka'}</Text>
            </View>
          </View>
        </View>

        {/* Switch to player mode */}
        <TouchableOpacity activeOpacity={0.9} style={styles.playerCtaWrap} onPress={() => setRole('player')}>
          <LinearGradient
            colors={[Colors.gradientStart, Colors.gradientEnd]}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            style={styles.playerCta}
          >
            <View style={styles.playerCtaIcon}>
              <Icon name="football" size={22} color={Colors.white} />
            </View>
            <Text style={styles.playerCtaText}>Switch to Player Mode</Text>
            <Icon name="chevron-forward" size={20} color={Colors.white} />
          </LinearGradient>
        </TouchableOpacity>

        {/* ACCOUNT */}
        <SectionHeader icon="person-outline" title="ACCOUNT" />
        <View style={styles.section}>
          <SettingsRow icon="create-outline" label="Edit Profile" onPress={() => navigation.navigate('OwnerEditProfile')} />
          {isOwner && <View style={styles.rowDivider} />}
          {isOwner && <SettingsRow icon="shield-checkmark-outline" label="Security" onPress={() => navigation.navigate('SecuritySettings')} />}
        </View>

        {/* BUSINESS (nothing here for staff without the reviews permission) */}
        {(isOwner || can('manage_reviews')) && <SectionHeader icon="briefcase-outline" title="BUSINESS" />}
        {(isOwner || can('manage_reviews')) && <View style={styles.section}>
          {can('manage_reviews') && (
            <SettingsRow
              icon="star-outline"
              label="Customer Reviews"
              onPress={() => navigation.navigate('OwnerReviews')}
            />
          )}
          {isOwner && (
            <>
              <View style={styles.rowDivider} />
              <SettingsRow
                icon="card-outline"
                label="Payout Methods"
                onPress={() => navigation.navigate('PayoutMethods')}
                badge={payoutBadge}
              />
              <View style={styles.rowDivider} />
              <SettingsRow
                icon="people-outline"
                label="Staff & Permissions"
                onPress={() => navigation.navigate('StaffManagement')}
                badge={staffBadge}
              />
              <View style={styles.rowDivider} />
              <SettingsRow icon="document-text-outline" label="Tax Documents" onPress={() => navigation.navigate('TaxDocuments')} />
              <View style={styles.rowDivider} />
              <SettingsRow icon="business-outline" label="Business Details" onPress={() => navigation.navigate('BusinessDetails')} />
            </>
          )}
        </View>}

        {/* SUPPORT & LEGAL */}
        <SectionHeader icon="hammer-outline" title="SUPPORT & LEGAL" />
        <View style={styles.section}>
          <SettingsRow icon="mail-outline" label="Contact Support" onPress={() => navigation.navigate('ContactSupport')} />
          <View style={styles.rowDivider} />
          <SettingsRow icon="eye-outline" label="Privacy Policy" onPress={() => navigation.navigate('Legal', { doc: 'privacy' })} />
          <View style={styles.rowDivider} />
          <SettingsRow icon="document-outline" label="Terms of Service" onPress={() => navigation.navigate('Legal', { doc: 'terms' })} />
        </View>

        {/* Log out */}
        <TouchableOpacity style={styles.logoutRow} onPress={handleLogout} activeOpacity={0.7}>
          <View style={styles.logoutIcon}>
            <Icon name="log-out-outline" size={19} color="#DC2626" />
          </View>
          <Text style={styles.logoutText}>Log Out</Text>
          <Icon name="chevron-forward" size={18} color="#F87171" />
        </TouchableOpacity>

        <Text style={styles.version}>Eturf Admin v1.0.0</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing[5], height: 56, position: 'relative' },
  topBarTitle: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.lg, color: Colors.textPrimary, letterSpacing: -0.3 },
  moreBtn: { position: 'absolute', right: Spacing[5], padding: 4 },

  identity: { alignItems: 'center', marginTop: Spacing[2], marginBottom: Spacing[5], paddingHorizontal: Spacing[5] },
  avatarContainer: { position: 'relative', marginBottom: Spacing[3] },
  editAvatarBtn: { position: 'absolute', bottom: 0, right: -2, width: 28, height: 28, borderRadius: 14, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center', borderWidth: 2.5, borderColor: Colors.pageBg },
  verifiedBadge: { position: 'absolute', top: 0, right: -2, width: 22, height: 22, borderRadius: 11, backgroundColor: '#2ECC71', alignItems: 'center', justifyContent: 'center', borderWidth: 2.5, borderColor: Colors.pageBg },
  profileName: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['2xl'], color: Colors.textPrimary, letterSpacing: -0.4, marginBottom: Spacing[2], textAlign: 'center' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2] },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing[2.5],
    paddingVertical: 3,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  statusBadgeVerified: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  statusBadgePending: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
  },
  statusBadgeText: {
    fontFamily: Typography.Fonts.bodyBold,
    fontSize: 10,
    letterSpacing: 0.2,
  },
  statusTextVerified: {
    color: '#059669',
  },
  statusTextPending: {
    color: '#D97706',
  },
  locationPill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Colors.card, paddingHorizontal: Spacing[3], paddingVertical: 3, borderRadius: BorderRadius.full, borderWidth: 1, borderColor: Colors.borderLight },
  locationText: { fontFamily: Typography.Fonts.bodyMedium, fontSize: 11, color: Colors.textSecondary },

  playerCtaWrap: { marginHorizontal: Spacing[5], marginBottom: Spacing[2] },
  playerCta: { flexDirection: 'row', alignItems: 'center', gap: Spacing[3], borderRadius: BorderRadius['2xl'], padding: Spacing[4] },
  playerCtaIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  playerCtaText: { flex: 1, fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.base, color: Colors.white },

  sectionLabel: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2], paddingHorizontal: Spacing[5], marginTop: Spacing[4], marginBottom: Spacing[2] },
  sectionLabelText: { fontFamily: Typography.Fonts.bodyBold, fontSize: 11, color: Colors.primary, letterSpacing: 1.2 },

  section: { marginHorizontal: Spacing[5], backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 8, elevation: 1, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing[4], paddingVertical: Spacing[4] },
  rowIcon: { width: 34, height: 34, borderRadius: BorderRadius.lg, backgroundColor: Colors.pageBg, alignItems: 'center', justifyContent: 'center', marginRight: Spacing[3] },
  rowLabel: { flex: 1, fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  rowBadge: { backgroundColor: Colors.primaryLight, borderRadius: BorderRadius.full, paddingHorizontal: Spacing[2], paddingVertical: 2, marginRight: Spacing[2] },
  rowBadgeText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: 10, color: Colors.primary },
  rowDivider: { height: 1, backgroundColor: Colors.borderLight, marginLeft: Spacing[4] + 34 + Spacing[3] },

  logoutRow: { flexDirection: 'row', alignItems: 'center', marginHorizontal: Spacing[5], marginTop: Spacing[4], backgroundColor: '#FFF7F7', borderRadius: BorderRadius['2xl'], borderWidth: 1, borderColor: '#FECACA', paddingHorizontal: Spacing[4], paddingVertical: Spacing[4], shadowColor: '#991B1B', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 6, elevation: 1 },
  logoutIcon: { width: 38, height: 38, borderRadius: BorderRadius.lg, backgroundColor: '#FEE2E2', alignItems: 'center', justifyContent: 'center', marginRight: Spacing[3] },
  logoutText: { flex: 1, fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: '#B91C1C', letterSpacing: 0.1 },

  version: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.textTertiary, textAlign: 'center', marginTop: Spacing[5] },
});
