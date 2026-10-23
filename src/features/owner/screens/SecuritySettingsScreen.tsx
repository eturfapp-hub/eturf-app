import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Switch,
  Alert,
  ActivityIndicator,
  RefreshControl,
  Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as LocalAuthentication from 'expo-local-authentication';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { OwnerSettingsScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { DataService } from '../../../services/data.service';
import { AuthService } from '../../../services/auth.service';

type Props = OwnerSettingsScreenProps<'SecuritySettings'>;

export type Device = {
  _id: string;
  deviceId?: string;
  deviceName?: string;
  platform: 'android' | 'ios' | 'web';
  appVersion?: string;
  lastSeen: string;
  isCurrent?: boolean;
  location?: string;
  ipAddress?: string;
};

const BIOMETRIC_STORAGE_KEY = '@eturf_biometric_enabled';

function fmtLastSeen(iso: string) {
  try {
    const diffMs = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return 'Active now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days < 30) return `${days}d ago`;
    return new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
  } catch {
    return 'Recently';
  }
}

export default function SecuritySettingsScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();

  // Security Toggles
  const [biometric, setBiometric] = useState(false);
  const [devices, setDevices] = useState<Device[]>([]);

  // Hardware Biometric Capability
  const [biometricSupported, setBiometricSupported] = useState(false);
  const [biometricEnrolled, setBiometricEnrolled] = useState(false);
  const [biometricTypeLabel, setBiometricTypeLabel] = useState('Biometric Login');

  // Loading & In-Flight States
  const [initialLoading, setInitialLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isUpdatingBiometric, setIsUpdatingBiometric] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [isRevokingAll, setIsRevokingAll] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Transient Toast Feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (message: string) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage((cur) => (cur === message ? null : cur));
    }, 3500);
  };

  // ─── Detect Hardware Biometrics (Expo LocalAuthentication) ──────────────────
  useEffect(() => {
    async function checkHardwareBiometrics() {
      try {
        const hasHardware = await LocalAuthentication.hasHardwareAsync();
        setBiometricSupported(hasHardware);

        if (hasHardware) {
          const isEnrolled = await LocalAuthentication.isEnrolledAsync();
          setBiometricEnrolled(isEnrolled);

          const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
          if (types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
            setBiometricTypeLabel('Face ID');
          } else if (types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
            setBiometricTypeLabel(Platform.OS === 'ios' ? 'Touch ID' : 'Fingerprint Unlock');
          } else if (types.includes(LocalAuthentication.AuthenticationType.IRIS)) {
            setBiometricTypeLabel('Iris Recognition');
          } else {
            setBiometricTypeLabel(Platform.OS === 'ios' ? 'Face ID / Touch ID' : 'Biometric Login');
          }
        }
      } catch {
        setBiometricSupported(false);
        setBiometricEnrolled(false);
      }
    }
    checkHardwareBiometrics();
  }, []);

  // ─── Data Fetching ─────────────────────────────────────────────────────────
  const fetchSecurityData = useCallback(async (isPullRefresh = false) => {
    try {
      if (isPullRefresh) {
        setIsRefreshing(true);
      } else {
        setInitialLoading(true);
      }
      setLoadError(null);

      const [settingsRes, devicesRes, localBio] = await Promise.all([
        DataService.getSecuritySettings().catch(() => null),
        DataService.getDevices().catch(() => []),
        AsyncStorage.getItem(BIOMETRIC_STORAGE_KEY).catch(() => null),
      ]);

      if (settingsRes) {
        setBiometric(
          settingsRes.biometricEnabled !== undefined
            ? Boolean(settingsRes.biometricEnabled)
            : localBio === 'true',
        );
      } else if (localBio !== null) {
        setBiometric(localBio === 'true');
      }

      // Format devices list and ensure current device is tagged
      if (Array.isArray(devicesRes)) {
        const hasExplicitCurrent = devicesRes.some((d) => d.isCurrent);
        const mappedDevices: Device[] = devicesRes.map((d, index) => ({
          ...d,
          isCurrent: hasExplicitCurrent
            ? Boolean(d.isCurrent)
            : index === 0 && (d.platform === Platform.OS || d.platform === 'ios' || d.platform === 'android'),
        }));
        setDevices(mappedDevices);
      }
    } catch {
      setLoadError('Failed to load security settings. Pull down to retry.');
    } finally {
      setInitialLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchSecurityData(false);
    }, [fetchSecurityData]),
  );

  // ─── Biometric Login Toggle (expo-local-authentication) ───────────────────
  const handleToggleBiometric = async (targetVal: boolean) => {
    if (isUpdatingBiometric) return;

    if (targetVal) {
      if (!biometricSupported) {
        Alert.alert(
          'Biometrics Not Supported',
          'This device does not support biometric authentication hardware.',
        );
        return;
      }

      if (!biometricEnrolled) {
        Alert.alert(
          'Biometrics Not Enrolled',
          `No ${biometricTypeLabel} data was found on this device. Please enroll your biometrics in device settings first.`,
        );
        return;
      }

      try {
        setIsUpdatingBiometric(true);

        const authResult = await LocalAuthentication.authenticateAsync({
          promptMessage: `Verify your identity to enable ${biometricTypeLabel}`,
          cancelLabel: 'Cancel',
          fallbackLabel: 'Enter Passcode',
          disableDeviceFallback: false,
        });

        if (!authResult.success) {
          if (authResult.error !== 'user_cancel') {
            Alert.alert('Verification Failed', 'Could not verify your identity. Biometric login remains disabled.');
          }
          setIsUpdatingBiometric(false);
          return;
        }

        await AsyncStorage.setItem(BIOMETRIC_STORAGE_KEY, 'true');
        await DataService.toggleBiometric(true);
        setBiometric(true);
        showToast(`${biometricTypeLabel} login activated`);
      } catch {
        Alert.alert('Update Failed', 'Could not enable biometric login. Please try again.');
      } finally {
        setIsUpdatingBiometric(false);
      }
    } else {
      Alert.alert(
        `Disable ${biometricTypeLabel}`,
        `Are you sure you want to turn off ${biometricTypeLabel} for this app? You will need to sign in with standard code verification.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Turn Off',
            style: 'destructive',
            onPress: async () => {
              try {
                setIsUpdatingBiometric(true);
                await AsyncStorage.setItem(BIOMETRIC_STORAGE_KEY, 'false');
                await DataService.toggleBiometric(false);
                setBiometric(false);
                showToast(`${biometricTypeLabel} login disabled`);
              } catch {
                Alert.alert('Update Failed', 'Could not update biometric preferences.');
              } finally {
                setIsUpdatingBiometric(false);
              }
            },
          },
        ],
      );
    }
  };

  // ─── Revoke Specific Device ───────────────────────────────────────────────
  const handleRevokeDevice = (device: Device) => {
    if (device.isCurrent) {
      Alert.alert(
        'Current Device',
        'This is your active session. Signing out here will log you out of your owner account on this device.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Sign Out of Account',
            style: 'destructive',
            onPress: async () => {
              try {
                setRevokingId(device._id);
                await AuthService.signOut();
              } catch {
                Alert.alert('Sign Out Failed', 'Could not sign out. Please try again.');
              } finally {
                setRevokingId(null);
              }
            },
          },
        ],
      );
      return;
    }

    Alert.alert(
      'Sign Out Device',
      `Revoke session for ${device.deviceName || device.platform.toUpperCase()}? This device will be signed out immediately.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out Device',
          style: 'destructive',
          onPress: async () => {
            try {
              setRevokingId(device._id);
              await DataService.revokeDevice(device._id);
              setDevices((prev) => prev.filter((x) => x._id !== device._id));
              showToast('Device session signed out');
            } catch {
              Alert.alert('Action Failed', 'Could not sign out this device. Please try again.');
            } finally {
              setRevokingId(null);
            }
          },
        },
      ],
    );
  };

  // ─── Revoke All Other Devices ─────────────────────────────────────────────
  const otherDevices = devices.filter((d) => !d.isCurrent);

  const handleRevokeAllOtherDevices = () => {
    if (otherDevices.length === 0 || isRevokingAll) return;

    Alert.alert(
      'Sign Out All Other Devices',
      `This will terminate ${otherDevices.length} active session${otherDevices.length > 1 ? 's' : ''} across all other phones and web browsers. Your current device will remain signed in.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out All Others',
          style: 'destructive',
          onPress: async () => {
            try {
              setIsRevokingAll(true);
              await DataService.revokeAllDevices();
              setDevices((prev) => prev.filter((d) => d.isCurrent));
              showToast('All other sessions signed out');
            } catch {
              Alert.alert('Action Failed', 'Could not sign out devices. Please try again.');
            } finally {
              setIsRevokingAll(false);
            }
          },
        },
      ],
    );
  };


  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader title="Security" onBack={() => navigation.goBack()} />
      </View>

      {/* Floating Toast Notification */}
      {toastMessage && (
        <View style={[styles.toastContainer, { top: insets.top + 60 }]}>
          <Icon name="checkmark-circle" size={18} color={Colors.white} />
          <Text style={styles.toastText}>{toastMessage}</Text>
        </View>
      )}

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + Spacing[8] }}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => fetchSecurityData(true)}
            colors={[Colors.primary]}
            tintColor={Colors.primary}
          />
        }
      >
        {/* Intro Section */}
        <View style={styles.introWrap}>
          <Text style={styles.sectionChip}>ACCOUNT SECURITY</Text>
          <Text style={styles.introTitle}>Privacy & Protection</Text>
          <Text style={styles.introSub}>
            Protect your venue bookings, financial payouts, and staff access with official authentication protocols.
          </Text>
        </View>
        {/* Error Retry Banner */}
        {loadError && (
          <View style={styles.errorBanner}>
            <Icon name="alert-circle-outline" size={18} color="#DC2626" />
            <Text style={styles.errorText}>{loadError}</Text>
            <TouchableOpacity onPress={() => fetchSecurityData(false)}>
              <Text style={styles.retryButton}>Retry</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Initial Loading Indicator */}
        {initialLoading && !isRefreshing ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="small" color={Colors.primary} />
            <Text style={styles.loadingText}>Loading security settings...</Text>
          </View>
        ) : (
          <>
            {/* Biometric Card */}
            <View style={styles.toggleCard}>
              <View style={styles.toggleCardLeft}>
                <View style={styles.toggleIcon}>
                  <Icon name="finger-print" size={22} color={Colors.primary} />
                </View>
                <View style={styles.toggleInfo}>
                  <View style={styles.toggleTitleRow}>
                    <Text style={styles.toggleTitle}>{biometricTypeLabel}</Text>
                    {biometric ? (
                      <View style={styles.activeBadge}>
                        <Text style={styles.activeBadgeText}>ACTIVE</Text>
                      </View>
                    ) : (
                      <View style={styles.inactiveBadge}>
                        <Text style={styles.inactiveBadgeText}>OFF</Text>
                      </View>
                    )}
                  </View>
                  <Text style={styles.toggleSub}>
                    Use native {biometricTypeLabel} hardware to securely unlock the app and authenticate actions.
                  </Text>
                  {!biometricSupported && (
                    <Text style={styles.hardwareWarning}>Hardware not available on this device</Text>
                  )}
                </View>
              </View>
              {isUpdatingBiometric ? (
                <ActivityIndicator size="small" color={Colors.primary} style={{ marginRight: 8 }} />
              ) : (
                <Switch
                  value={biometric}
                  onValueChange={handleToggleBiometric}
                  trackColor={{ false: Colors.border, true: Colors.primaryLight }}
                  thumbColor={biometric ? Colors.primary : Colors.textTertiary}
                  ios_backgroundColor={Colors.border}
                  disabled={isUpdatingBiometric || !biometricSupported}
                />
              )}
            </View>

            {/* Security Best Practices Tip Card */}
            <View style={styles.tipsCard}>
              <View style={styles.tipsHeader}>
                <Icon name="bulb-outline" size={18} color={Colors.primary} />
                <Text style={styles.tipsTitle}>Owner Security Practices</Text>
              </View>
              <Text style={styles.tipsText}>
                • Never share your login verification code with anyone, including Eturf support.
              </Text>
              <Text style={styles.tipsText}>
                • Use Staff Management to assign permissions rather than sharing account credentials.
              </Text>
              <Text style={styles.tipsText}>
                • Periodically revoke older sessions to keep your venue payouts protected.
              </Text>
            </View>

            {/* Signed-in Devices Header */}
            <View style={styles.activityHeader}>
              <View>
                <Text style={styles.activityTitle}>Signed-in Devices</Text>
                <Text style={styles.activitySub}>
                  {devices.length} active session{devices.length === 1 ? '' : 's'}
                </Text>
              </View>
              {otherDevices.length > 0 && (
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={handleRevokeAllOtherDevices}
                  disabled={isRevokingAll}
                  style={styles.signOutAllBtn}
                >
                  {isRevokingAll ? (
                    <ActivityIndicator size="small" color="#DC2626" />
                  ) : (
                    <Text style={styles.signOutAll}>Sign out others ({otherDevices.length})</Text>
                  )}
                </TouchableOpacity>
              )}
            </View>

            {/* Devices List */}
            {devices.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Icon name="phone-portrait-outline" size={36} color={Colors.textTertiary} />
                <Text style={styles.emptyTitle}>No Other Active Sessions</Text>
                <Text style={styles.emptyText}>
                  Your account is only signed in on this current device.
                </Text>
              </View>
            ) : (
              devices.map((device, idx) => {
                const isItemCurrent = Boolean(device.isCurrent);
                const isRevokingThis = revokingId === device._id;
                const deviceKey = device._id || (device as any).id || device.deviceId || `device-${idx}`;

                const platformIcon =
                  device.platform === 'ios'
                    ? 'phone-portrait-outline'
                    : device.platform === 'android'
                    ? 'phone-portrait-outline'
                    : 'desktop-outline';

                const displayName =
                  device.deviceName ||
                  (device.platform === 'ios'
                    ? 'Apple Device'
                    : device.platform === 'android'
                    ? 'Android Device'
                    : 'Web Browser');

                return (
                  <View
                    key={deviceKey}
                    style={[
                      styles.deviceRow,
                      isItemCurrent && styles.currentDeviceRow,
                    ]}
                  >
                    <View style={[styles.deviceIconBox, isItemCurrent && styles.currentIconBox]}>
                      <Icon
                        name={platformIcon}
                        size={20}
                        color={isItemCurrent ? Colors.primary : Colors.textSecondary}
                      />
                    </View>

                    <View style={styles.deviceInfo}>
                      <View style={styles.deviceNameRow}>
                        <Text style={styles.deviceName} numberOfLines={1}>
                          {displayName}
                        </Text>
                        {isItemCurrent && (
                          <View style={styles.currentChip}>
                            <Text style={styles.currentChipText}>THIS DEVICE</Text>
                          </View>
                        )}
                      </View>

                      <Text style={styles.deviceMeta}>
                        {fmtLastSeen(device.lastSeen)}
                        {device.location ? ` · ${device.location}` : ''}
                        {device.appVersion ? ` · ${device.appVersion}` : ''}
                      </Text>
                    </View>

                    <TouchableOpacity
                      style={[
                        styles.revokeBtn,
                        isItemCurrent && styles.currentSignOutBtn,
                        isRevokingThis && { opacity: 0.6 },
                      ]}
                      activeOpacity={0.8}
                      onPress={() => handleRevokeDevice(device)}
                      disabled={isRevokingThis}
                    >
                      {isRevokingThis ? (
                        <ActivityIndicator size="small" color="#DC2626" />
                      ) : (
                        <Text style={[styles.revokeBtnText, isItemCurrent && styles.currentSignOutText]}>
                          {isItemCurrent ? 'LOG OUT' : 'REVOKE'}
                        </Text>
                      )}
                    </TouchableOpacity>
                  </View>
                );
              })
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  toastContainer: {
    position: 'absolute',
    left: Spacing[5],
    right: Spacing[5],
    zIndex: 999,
    backgroundColor: '#1E293B',
    borderRadius: BorderRadius.xl,
    paddingVertical: Spacing[3],
    paddingHorizontal: Spacing[4],
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[3],
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 6,
  },
  toastText: {
    fontFamily: Typography.Fonts.bodySemiBold,
    fontSize: Typography.fontSize.sm,
    color: Colors.white,
    flex: 1,
  },

  introWrap: { paddingHorizontal: Spacing[5], paddingTop: Spacing[4], paddingBottom: Spacing[3] },
  sectionChip: { fontFamily: Typography.Fonts.bodyBold, fontSize: 10, color: Colors.primary, letterSpacing: 1.4, marginBottom: Spacing[2] },
  introTitle: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['2xl'], color: Colors.textPrimary, letterSpacing: -0.4, marginBottom: Spacing[2] },
  introSub: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.base, color: Colors.textSecondary, lineHeight: 22 },

  healthCard: {
    marginHorizontal: Spacing[5],
    marginBottom: Spacing[4],
    backgroundColor: Colors.card,
    borderRadius: BorderRadius['2xl'],
    padding: Spacing[4],
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing[3],
    borderWidth: 1,
    borderColor: Colors.borderLight,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  healthIconBox: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  healthInfo: { flex: 1 },
  healthBadgeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  healthTitle: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  statusPill: { borderRadius: BorderRadius.full, paddingHorizontal: Spacing[2], paddingVertical: 2 },
  statusPillText: { fontFamily: Typography.Fonts.bodyBold, fontSize: 9, letterSpacing: 0.6 },
  healthSub: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, lineHeight: 19 },
  verifiedRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: Spacing[2] },
  verifiedText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.xs, color: Colors.textSecondary },

  errorBanner: {
    marginHorizontal: Spacing[5],
    marginBottom: Spacing[3],
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    borderRadius: BorderRadius.xl,
    padding: Spacing[3],
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
  },
  errorText: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: '#DC2626', flex: 1 },
  retryButton: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: '#DC2626', textDecorationLine: 'underline' },

  loadingContainer: {
    paddingVertical: Spacing[8],
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing[2],
  },
  loadingText: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary },

  toggleCard: {
    marginHorizontal: Spacing[5],
    marginBottom: Spacing[3],
    backgroundColor: Colors.card,
    borderRadius: BorderRadius['2xl'],
    padding: Spacing[4],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: Colors.borderLight,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  toggleCardLeft: { flex: 1, flexDirection: 'row', alignItems: 'flex-start', gap: Spacing[3], marginRight: Spacing[3] },
  toggleIcon: { width: 44, height: 44, borderRadius: BorderRadius.xl, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  toggleInfo: { flex: 1 },
  toggleTitleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2], flexWrap: 'wrap', marginBottom: 4 },
  toggleTitle: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  activeBadge: { backgroundColor: '#E8F5EE', borderRadius: BorderRadius.full, paddingHorizontal: Spacing[2], paddingVertical: 1 },
  activeBadgeText: { fontFamily: Typography.Fonts.bodyBold, fontSize: 9, color: '#2D9B5A', letterSpacing: 0.5 },
  inactiveBadge: { backgroundColor: Colors.pageBg, borderRadius: BorderRadius.full, paddingHorizontal: Spacing[2], paddingVertical: 1, borderWidth: 1, borderColor: Colors.borderLight },
  inactiveBadgeText: { fontFamily: Typography.Fonts.bodyBold, fontSize: 9, color: Colors.textTertiary, letterSpacing: 0.5 },
  toggleSub: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, lineHeight: 18 },
  hardwareWarning: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.xs, color: '#D97706', marginTop: 4 },

  tipsCard: {
    marginHorizontal: Spacing[5],
    marginTop: Spacing[1],
    marginBottom: Spacing[4],
    backgroundColor: '#F8FAFC',
    borderRadius: BorderRadius.xl,
    padding: Spacing[4],
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  tipsHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2], marginBottom: Spacing[2] },
  tipsTitle: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.textPrimary },
  tipsText: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.textSecondary, lineHeight: 17, marginBottom: 4 },

  activityHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing[5], marginTop: Spacing[1], marginBottom: Spacing[3] },
  activityTitle: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.lg, color: Colors.textPrimary },
  activitySub: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.textSecondary, marginTop: 1 },
  signOutAllBtn: { paddingVertical: Spacing[1], paddingHorizontal: Spacing[2] },
  signOutAll: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: '#DC2626' },

  emptyContainer: {
    marginHorizontal: Spacing[5],
    paddingVertical: Spacing[6],
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    borderStyle: 'dashed',
  },
  emptyTitle: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.textPrimary, marginTop: Spacing[2] },
  emptyText: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.textTertiary, textAlign: 'center', marginTop: 4, paddingHorizontal: Spacing[6] },

  deviceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing[4],
    paddingVertical: Spacing[3],
    backgroundColor: Colors.card,
    marginHorizontal: Spacing[5],
    marginBottom: Spacing[2],
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 1,
  },
  currentDeviceRow: {
    borderColor: Colors.primary,
    backgroundColor: '#FAFCFF',
  },
  deviceIconBox: { width: 40, height: 40, borderRadius: BorderRadius.lg, backgroundColor: Colors.pageBg, alignItems: 'center', justifyContent: 'center', marginRight: Spacing[3] },
  currentIconBox: { backgroundColor: Colors.primaryLight },
  deviceInfo: { flex: 1, marginRight: Spacing[2] },
  deviceNameRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2], marginBottom: 2 },
  deviceName: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary, maxWidth: 170 },
  currentChip: { backgroundColor: Colors.primaryLight, borderRadius: BorderRadius.full, paddingHorizontal: Spacing[2], paddingVertical: 1 },
  currentChipText: { fontFamily: Typography.Fonts.bodyBold, fontSize: 9, color: Colors.primary, letterSpacing: 0.5 },
  deviceMeta: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.textSecondary },
  revokeBtn: { backgroundColor: '#FEF2F2', borderRadius: BorderRadius.full, paddingHorizontal: Spacing[3], paddingVertical: Spacing[2], minWidth: 64, alignItems: 'center', justifyContent: 'center' },
  revokeBtnText: { fontFamily: Typography.Fonts.bodyBold, fontSize: 10, color: '#DC2626', letterSpacing: 0.5 },
  currentSignOutBtn: { backgroundColor: Colors.pageBg, borderWidth: 1, borderColor: Colors.borderLight },
  currentSignOutText: { fontFamily: Typography.Fonts.bodyBold, fontSize: 10, color: Colors.textSecondary, letterSpacing: 0.5 },
});
