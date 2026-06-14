import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Switch } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { OwnerSettingsScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';

type Props = OwnerSettingsScreenProps<'SecuritySettings'>;

const DEVICES = [
  { id: '1', name: 'MacBook Pro 16', location: 'Dhaka, BD', client: 'Safari Browser', current: true },
  { id: '2', name: 'iPhone 15 Pro',  location: 'Dhaka, BD', client: 'App v1.0', current: false },
  { id: '3', name: 'Windows Desktop', location: 'Chittagong, BD', client: 'Chrome Browser', current: false },
];

export default function SecuritySettingsScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [twoFA, setTwoFA] = useState(true);
  const [biometric, setBiometric] = useState(true);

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
            onValueChange={setTwoFA}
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
            onValueChange={setBiometric}
            trackColor={{ false: Colors.border, true: Colors.primaryLight }}
            thumbColor={biometric ? Colors.primary : Colors.textTertiary}
            ios_backgroundColor={Colors.border}
          />
        </View>

        {/* Recent Activity */}
        <View style={styles.activityHeader}>
          <Text style={styles.activityTitle}>Recent Activity</Text>
          <TouchableOpacity activeOpacity={0.7}>
            <Text style={styles.signOutAll}>Sign out all</Text>
          </TouchableOpacity>
        </View>

        {DEVICES.map((device) => (
          <View key={device.id} style={styles.deviceRow}>
            <View style={styles.deviceIconBox}>
              <Icon
                name={device.name.includes('iPhone') ? 'phone-portrait-outline' : device.name.includes('Mac') ? 'laptop-outline' : 'desktop-outline'}
                size={18}
                color={Colors.textSecondary}
              />
            </View>
            <View style={styles.deviceInfo}>
              <View style={styles.deviceNameRow}>
                <Text style={styles.deviceName}>{device.name}</Text>
                {device.current && (
                  <View style={styles.currentChip}>
                    <Text style={styles.currentChipText}>CURRENT</Text>
                  </View>
                )}
              </View>
              <Text style={styles.deviceMeta}>{device.location} · {device.client}</Text>
            </View>
            {device.current ? (
              <TouchableOpacity activeOpacity={0.7}>
                <Icon name="ellipsis-vertical" size={18} color={Colors.textTertiary} />
              </TouchableOpacity>
            ) : device.name.includes('Windows') ? (
              <TouchableOpacity style={styles.revokeBtn} activeOpacity={0.8}>
                <Text style={styles.revokeBtnText}>REVOKE</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity activeOpacity={0.7}>
                <Icon name="ellipsis-vertical" size={18} color={Colors.textTertiary} />
              </TouchableOpacity>
            )}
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
