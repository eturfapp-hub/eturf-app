import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Modal } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import type { PlayerProfileScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { Avatar } from '../../../components/ui/Avatar';
import { Button } from '../../../components/ui/Button';
import { SectionLabel } from '../../../components/ui/SectionLabel';
import { ListRow } from '../../../components/shared/ListRow';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { useAuthStore, isOwnerRole } from '../../../store/authStore';
import { AuthService } from '../../../services/auth.service';

type Props = PlayerProfileScreenProps<'Profile'>;

export default function UserProfileScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { isLoggedIn, hasOwnerAccount, setRole, user } = useAuthStore();
  const [showLogout, setShowLogout] = useState(false);
  const isOwner = hasOwnerAccount || isOwnerRole(user?.role);

  if (!isLoggedIn) {
    return (
      <View style={styles.screen}>
        <View style={{ paddingTop: insets.top }}>
          <ScreenHeader title="Profile" />
        </View>
        <View style={styles.guestContainer}>
          <View style={styles.guestAvatar}>
            <Icon name="person" size={40} color={Colors.textTertiary} />
          </View>
          <Text style={styles.guestTitle}>You're browsing as a guest</Text>
          <Text style={styles.guestSub}>Sign in to manage your profile, track bookings, and access rewards.</Text>
          <TouchableOpacity
            style={styles.guestSignInBtn}
            activeOpacity={0.85}
            onPress={() => (navigation as any).navigate('Auth')}
          >
            <Text style={styles.guestSignInText}>Sign In / Register</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader title="Profile" onBack={() => navigation.goBack()} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: Spacing[5], paddingBottom: Spacing[10] }}>
        {/* Identity */}
        <View style={styles.identity}>
          <View>
            <Avatar uri={user?.profilePhoto} name={user?.name ?? ''} size={92} ring />
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Edit profile" style={styles.editAvatar} onPress={() => navigation.navigate('EditProfile')}>
              <Icon name="pencil" size={13} color={Colors.white} />
            </TouchableOpacity>
          </View>
          <Text style={styles.name}>{user?.name ?? ''}</Text>
          <Text style={styles.email}>{(user as any)?.email ?? ''}</Text>
        </View>

        {/* Owner CTA */}
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() => (isOwner ? setRole('owner') : navigation.navigate('OwnerVerifyIdentity'))}
        >
          <LinearGradient
            colors={[Colors.gradientStart, Colors.gradientEnd]}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            style={styles.ownerCta}
          >
            <View style={styles.ownerIcon}>
              <Icon name={isOwner ? 'grid' : 'storefront-outline'} size={22} color={Colors.white} />
            </View>
            <Text style={styles.ownerText}>{isOwner ? 'Switch to Owner Dashboard' : 'Become an Owner'}</Text>
            <Icon name="chevron-forward" size={20} color={Colors.white} />
          </LinearGradient>
        </TouchableOpacity>

        {/* Account settings */}
        <SectionLabel style={styles.sectionLabel}>Account Settings</SectionLabel>
        <View style={styles.group}>
          <ListRow icon="person-outline" label="Edit Profile" onPress={() => navigation.navigate('EditProfile')} />
          <ListRow icon="mail-outline" label="Staff Invitations" onPress={() => navigation.navigate('StaffInvitations')} />
          <ListRow icon="ribbon-outline" label="Points & Milestones" onPress={() => navigation.navigate('Points')} />
          {/* My Friends — hidden for now, feature on hold. Restore this row (plus the
              Friends route in PlayerNavigator + navigation.ts) to bring it back. */}
          {/* <ListRow icon="people-outline" label="My Friends" onPress={() => navigation.navigate('Friends')} /> */}
        </View>

        {/* Promotions */}
        <SectionLabel style={styles.sectionLabel}>Promotions & Rewards</SectionLabel>
        <View style={styles.group}>
          <ListRow icon="qr-code-outline" label="Referral Code" onPress={() => navigation.navigate('ReferralCode')} />
          <ListRow icon="heart-outline" label="Favorites" onPress={() => navigation.navigate('Favorites')} />
        </View>

        {/* More */}
        <SectionLabel style={styles.sectionLabel}>More</SectionLabel>
        <View style={styles.group}>
          <ListRow icon="help-circle-outline" label="Support" onPress={() => navigation.navigate('Support')} />
          <ListRow icon="document-text-outline" label="Legal & Documents" onPress={() => navigation.navigate('LegalDocuments')} />
          <ListRow icon="log-out-outline" label="Log out" danger onPress={() => setShowLogout(true)} trailing={<View />} />
        </View>
      </ScrollView>

      {/* Logout modal */}
      <Modal transparent visible={showLogout} animationType="fade" onRequestClose={() => setShowLogout(false)}>
        <View style={styles.backdrop}>
          <View style={styles.modal}>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Close" style={styles.modalClose} onPress={() => setShowLogout(false)} hitSlop={hit}>
              <Icon name="close" size={22} color={Colors.textPrimary} />
            </TouchableOpacity>
            <View style={styles.modalIcon}><Icon name="log-out-outline" size={28} color={Colors.primary} /></View>
            <Text style={styles.modalTitle}>Log Out?</Text>
            <Text style={styles.modalBody}>
              Are you sure you want to log out of your account? You will need to enter your credentials to access your profile and saved gear again.
            </Text>
            <Button label="Logout" size="lg" onPress={() => { setShowLogout(false); AuthService.signOut(); }} style={{ marginBottom: Spacing[3] }} />
            <Button label="Cancel" size="lg" variant="secondary" onPress={() => setShowLogout(false)} />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const hit = { top: 8, bottom: 8, left: 8, right: 8 };

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  identity: { alignItems: 'center', marginTop: Spacing[4], marginBottom: Spacing[5] },
  editAvatar: { position: 'absolute', bottom: 0, right: -2, width: 30, height: 30, borderRadius: 15, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center', borderWidth: 2.5, borderColor: Colors.pageBg },
  name: { fontFamily: Typography.Fonts.bodyExtraBold, fontSize: Typography.fontSize['2xl'], color: Colors.textPrimary, marginTop: Spacing[3] },
  email: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.base, color: Colors.textSecondary, marginTop: 2 },

  ownerCta: { flexDirection: 'row', alignItems: 'center', borderRadius: BorderRadius['2xl'], padding: Spacing[4], gap: Spacing[3] },
  ownerIcon: { width: 44, height: 44, borderRadius: BorderRadius.lg, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  ownerText: { flex: 1, fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.md, color: Colors.white },

  sectionLabel: { marginTop: Spacing[6], marginBottom: Spacing[3], marginLeft: Spacing[1] },
  group: { backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], paddingVertical: Spacing[2], shadowColor: Colors.textPrimary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.04, shadowRadius: 14, elevation: 1 },

  guestContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing[8] },
  guestAvatar: { width: 96, height: 96, borderRadius: 48, backgroundColor: Colors.sectionBg, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing[5] },
  guestTitle: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.xl, color: Colors.textPrimary, letterSpacing: -0.3, marginBottom: Spacing[3], textAlign: 'center' },
  guestSub: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.base, color: Colors.textSecondary, textAlign: 'center', lineHeight: 22, marginBottom: Spacing[6] },
  guestSignInBtn: { width: '100%', backgroundColor: Colors.primary, borderRadius: BorderRadius['2xl'], height: 54, alignItems: 'center', justifyContent: 'center', shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25, shadowRadius: 12, elevation: 4 },
  guestSignInText: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.base, color: '#fff' },

  backdrop: { flex: 1, backgroundColor: 'rgba(20,28,24,0.55)', justifyContent: 'center', paddingHorizontal: Spacing[6] },
  modal: { backgroundColor: Colors.card, borderRadius: BorderRadius['3xl'], padding: Spacing[6], alignItems: 'center' },
  modalClose: { position: 'absolute', top: Spacing[4], right: Spacing[4] },
  modalIcon: { width: 60, height: 60, borderRadius: 30, backgroundColor: Colors.sectionBg, alignItems: 'center', justifyContent: 'center', marginTop: Spacing[3], marginBottom: Spacing[4] },
  modalTitle: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['2xl'], color: Colors.textPrimary, marginBottom: Spacing[2] },
  modalBody: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.base, color: Colors.textSecondary, textAlign: 'center', lineHeight: 22, marginBottom: Spacing[6] },
});
