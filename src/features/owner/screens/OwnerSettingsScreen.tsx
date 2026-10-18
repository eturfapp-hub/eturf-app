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
import { useAuthStore } from '../../../store/authStore';
import { AuthService, mapBackendUser } from '../../../services/auth.service';
import { DataService } from '../../../services/data.service';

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
  const [payoutBadge, setPayoutBadge] = React.useState<string | undefined>(undefined);
  const [staffBadge, setStaffBadge] = React.useState<string | undefined>(undefined);

  useFocusEffect(
    useCallback(() => {
      DataService.getCurrentUser().then((u) => setUser(mapBackendUser(u))).catch(() => {});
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
    }, []),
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
          <TouchableOpacity style={styles.moreBtn} activeOpacity={0.7}>
            <Icon name="ellipsis-vertical" size={20} color={Colors.textPrimary} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + Spacing[10] }}>
        {/* Profile card */}
        <View style={styles.profileCard}>
          <View style={styles.avatarWrap}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{user?.name?.trim()[0]?.toUpperCase() ?? '?'}</Text>
            </View>
            {user?.isVerified && (
              <View style={styles.verifiedBadge}>
                <Icon name="checkmark" size={10} color="#fff" />
              </View>
            )}
          </View>
          <Text style={styles.profileName}>{user?.name ?? ''}</Text>
          <Text style={styles.profileSub}>Turf Owner{user?.city ? ` · ${user.city}` : ''}</Text>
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
          <View style={styles.rowDivider} />
          <SettingsRow icon="shield-checkmark-outline" label="Security" onPress={() => navigation.navigate('SecuritySettings')} />
        </View>

        {/* BUSINESS */}
        <SectionHeader icon="briefcase-outline" title="BUSINESS" />
        <View style={styles.section}>
          <SettingsRow
            icon="star-outline"
            label="Customer Reviews"
            onPress={() => navigation.navigate('OwnerReviews')}
          />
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
        </View>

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
            <Icon name="log-out-outline" size={18} color="#E53E3E" />
          </View>
          <Text style={styles.logoutText}>Log Out</Text>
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

  profileCard: { alignItems: 'center', backgroundColor: Colors.card, marginHorizontal: Spacing[5], marginTop: Spacing[3], marginBottom: Spacing[5], borderRadius: BorderRadius['3xl'], padding: Spacing[5], shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.07, shadowRadius: 16, elevation: 4 },
  avatarWrap: { position: 'relative', marginBottom: Spacing[3] },
  avatar: { width: 72, height: 72, borderRadius: 36, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['2xl'], color: '#fff' },
  verifiedBadge: { position: 'absolute', bottom: 2, right: 2, width: 22, height: 22, borderRadius: 11, backgroundColor: '#2ECC71', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: Colors.card },
  profileName: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.xl, color: Colors.textPrimary, letterSpacing: -0.3, marginBottom: 4 },
  profileSub: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, marginBottom: Spacing[4] },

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

  logoutRow: { flexDirection: 'row', alignItems: 'center', marginHorizontal: Spacing[5], marginTop: Spacing[4], backgroundColor: '#FFF5F5', borderRadius: BorderRadius['2xl'], paddingHorizontal: Spacing[4], paddingVertical: Spacing[4] },
  logoutIcon: { width: 34, height: 34, borderRadius: BorderRadius.lg, backgroundColor: '#FED7D7', alignItems: 'center', justifyContent: 'center', marginRight: Spacing[3] },
  logoutText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: '#E53E3E' },

  version: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.textTertiary, textAlign: 'center', marginTop: Spacing[5] },
});
