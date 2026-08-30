import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Switch, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { OwnerSettingsScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { DataService } from '../../../services/data.service';

type Props = OwnerSettingsScreenProps<'SecuritySettings'>;

type Device = { _id: string; platform: 'android' | 'ios' | 'web'; appVersion?: string; lastSeen: string };

function fmtLastSeen(iso: string) {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Active now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default function SecuritySettingsScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [twoFA, setTwoFA] = useState(false);
  const [biometric, setBiometric] = useState(false);
  const [devices, setDevices] = useState<Device[]>([]);

  useFocusEffect(
    useCallback(() => {
      DataService.getSecuritySettings().then((s: { twoFaEnabled: boolean; biometricEnabled: boolean }) => {
        setTwoFA(s.twoFaEnabled);
        setBiometric(s.biometricEnabled);
      }).catch(() => {});
      DataService.getDevices().then(setDevices).catch(() => {});
    }, []),
  );

  const onToggle2FA = (val: boolean) => {
    setTwoFA(val);
    DataService.toggle2FA(val).catch(() => { setTwoFA(!val); Alert.alert('Could not update', 'Please try again.'); });
  };

  const onToggleBiometric = (val: boolean) => {
    setBiometric(val);
    DataService.toggleBiometric(val).catch(() => { setBiometric(!val); Alert.alert('Could not update', 'Please try again.'); });
  };

  const revoke = (device: Device) => {
    Alert.alert('Sign Out Device', 'This device will need to sign in again.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out', style: 'destructive',
        onPress: () => DataService.revokeDevice(device._id)
          .then(() => setDevices((d) => d.filter((x) => x._id !== device._id)))
          .catch(() => Alert.alert('Could not sign out device', 'Please try again.')),
      },
    ]);
  };

  const revokeAll = () => {
    if (devices.length === 0) return;
    Alert.alert('Sign Out All Devices', 'All other sessions will be signed out.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out All', style: 'destructive',
        onPress: () => DataService.revokeAllDevices().then(() => setDevices([])).catch(() => Alert.alert('Could not sign out devices', 'Please try again.')),
      },
    ]);
  };

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader title="Security" onBack={() => navigation.goBack()} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + Spacing[8] }}>
        {/* Section intro */}
        <View style={styles.introWrap}>
          <Text style={styles.sectionChip}>ACCOUNT SECURITY</Text>
          <Text style={styles.introTitle}>Privacy & Protection</Text>
          <Text style={styles.introSub}>
            Manage your login security and trusted devices to keep your account safe.
          </Text>
        </View>

        {/* 2FA card */}
        <View style={styles.toggleCard}>
          <View style={styles.toggleCardLeft}>
            <View style={styles.toggleIcon}>
              <Icon name="shield-checkmark" size={22} color={Colors.primary} />
            </View>
            <View style={styles.toggleInfo}>
              <View style={styles.toggleTitleRow}>
                <Text style={styles.toggleTitle}>Two-factor Auth</Text>
                <View style={styles.recommendedBadge}>
                  <Text style={styles.recommendedText}>RECOMMENDED</Text>
                </View>
              </View>
              <Text style={styles.toggleSub}>Require a code when signing in from a new device.</Text>
            </View>
          </View>
          <Switch
            value={twoFA}
            onValueChange={onToggle2FA}
            trackColor={{ false: Colors.border, true: Colors.primaryLight }}
            thumbColor={twoFA ? Colors.primary : Colors.textTertiary}
            ios_backgroundColor={Colors.border}
          />
        </View>

        {/* Biometric card */}
        <View style={styles.toggleCard}>
          <View style={styles.toggleCardLeft}>
            <View style={styles.toggleIcon}>
              <Icon name="finger-print" size={22} color={Colors.primary} />
            </View>
            <View style={styles.toggleInfo}>
              <View style={styles.toggleTitleRow}>
                <Text style={styles.toggleTitle}>Biometric Login</Text>
                <View style={styles.activeBadge}>
                  <Text style={styles.activeBadgeText}>ACTIVE</Text>
                </View>
              </View>
              <Text style={styles.toggleSub}>Use Face ID or fingerprint to unlock the app.</Text>
            </View>
          </View>
          <Switch
            value={biometric}
            onValueChange={onToggleBiometric}
            trackColor={{ false: Colors.border, true: Colors.primaryLight }}
            thumbColor={biometric ? Colors.primary : Colors.textTertiary}
            ios_backgroundColor={Colors.border}
          />
        </View>

        {/* Recent Activity */}
        <View style={styles.activityHeader}>
          <Text style={styles.activityTitle}>Signed-in Devices</Text>
          {devices.length > 0 && (
            <TouchableOpacity activeOpacity={0.7} onPress={revokeAll}>
              <Text style={styles.signOutAll}>Sign out all</Text>
            </TouchableOpacity>
          )}
        </View>

        {devices.length === 0 && (
          <Text style={styles.emptyText}>No other devices signed in.</Text>
        )}
        {devices.map((device) => (
          <View key={device._id} style={styles.deviceRow}>
            <View style={styles.deviceIconBox}>
              <Icon
                name={device.platform === 'ios' || device.platform === 'android' ? 'phone-portrait-outline' : 'desktop-outline'}
                size={18}
                color={Colors.textSecondary}
              />
            </View>
            <View style={styles.deviceInfo}>
              <Text style={styles.deviceName}>{device.platform.toUpperCase()}{device.appVersion ? ` · v${device.appVersion}` : ''}</Text>
              <Text style={styles.deviceMeta}>{fmtLastSeen(device.lastSeen)}</Text>
            </View>
            <TouchableOpacity style={styles.revokeBtn} activeOpacity={0.8} onPress={() => revoke(device)}>
              <Text style={styles.revokeBtnText}>REVOKE</Text>
            </TouchableOpacity>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  introWrap: { paddingHorizontal: Spacing[5], paddingTop: Spacing[4], paddingBottom: Spacing[5] },
  sectionChip: { fontFamily: Typography.Fonts.bodyBold, fontSize: 10, color: Colors.primary, letterSpacing: 1.4, marginBottom: Spacing[2] },
  introTitle: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['2xl'], color: Colors.textPrimary, letterSpacing: -0.4, marginBottom: Spacing[2] },
  introSub: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.base, color: Colors.textSecondary, lineHeight: 22 },

  toggleCard: { marginHorizontal: Spacing[5], marginBottom: Spacing[3], backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], padding: Spacing[4], flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderColor: Colors.borderLight, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 12, elevation: 3 },
  toggleCardLeft: { flex: 1, flexDirection: 'row', alignItems: 'flex-start', gap: Spacing[3], marginRight: Spacing[3] },
  toggleIcon: { width: 44, height: 44, borderRadius: BorderRadius.xl, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  toggleInfo: { flex: 1 },
  toggleTitleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2], flexWrap: 'wrap', marginBottom: 4 },
  toggleTitle: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  recommendedBadge: { backgroundColor: Colors.primaryLight, borderRadius: BorderRadius.full, paddingHorizontal: Spacing[2], paddingVertical: 1 },
  recommendedText: { fontFamily: Typography.Fonts.bodyBold, fontSize: 9, color: Colors.primary, letterSpacing: 0.5 },
  activeBadge: { backgroundColor: '#E8F5EE', borderRadius: BorderRadius.full, paddingHorizontal: Spacing[2], paddingVertical: 1 },
  activeBadgeText: { fontFamily: Typography.Fonts.bodyBold, fontSize: 9, color: '#2D9B5A', letterSpacing: 0.5 },
  toggleSub: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, lineHeight: 18 },

  activityHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing[5], marginTop: Spacing[2], marginBottom: Spacing[3] },
  activityTitle: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.lg, color: Colors.textPrimary },
  signOutAll: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: '#E53E3E' },
  emptyText: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textTertiary, textAlign: 'center', paddingVertical: Spacing[6] },

  deviceRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing[5], paddingVertical: Spacing[3], backgroundColor: Colors.card, marginHorizontal: Spacing[5], marginBottom: Spacing[2], borderRadius: BorderRadius.xl, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 8, elevation: 1 },
  deviceIconBox: { width: 40, height: 40, borderRadius: BorderRadius.lg, backgroundColor: Colors.pageBg, alignItems: 'center', justifyContent: 'center', marginRight: Spacing[3] },
  deviceInfo: { flex: 1 },
  deviceNameRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2], marginBottom: 2 },
  deviceName: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  currentChip: { backgroundColor: Colors.primaryLight, borderRadius: BorderRadius.full, paddingHorizontal: Spacing[2], paddingVertical: 1 },
  currentChipText: { fontFamily: Typography.Fonts.bodyBold, fontSize: 9, color: Colors.primary, letterSpacing: 0.5 },
  deviceMeta: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary },
  revokeBtn: { backgroundColor: '#FFF5F5', borderRadius: BorderRadius.full, paddingHorizontal: Spacing[3], paddingVertical: Spacing[1] },
  revokeBtnText: { fontFamily: Typography.Fonts.bodyBold, fontSize: 10, color: '#E53E3E', letterSpacing: 0.5 },
});
