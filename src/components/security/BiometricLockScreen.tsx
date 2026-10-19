import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as LocalAuthentication from 'expo-local-authentication';
import { Colors } from '../../theme/colors';
import { Typography } from '../../theme/typography';
import { BorderRadius, Spacing } from '../../theme/spacing';
import { BrandAssets } from '../../theme/brand';
import { Icon } from '../ui/Icon';

interface BiometricLockScreenProps {
  onUnlock: () => void;
  onSignOut?: () => void;
  biometricLabel?: string;
}

export default function BiometricLockScreen({
  onUnlock,
  onSignOut,
  biometricLabel = Platform.OS === 'ios' ? 'Face ID' : 'Biometrics',
}: BiometricLockScreenProps) {
  const insets = useSafeAreaInsets();
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [authFailed, setAuthFailed] = useState(false);

  const authenticate = useCallback(async () => {
    try {
      setIsAuthenticating(true);
      setAuthFailed(false);

      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: `Unlock Eturf with ${biometricLabel}`,
        fallbackLabel: 'Use Device Passcode',
        cancelLabel: 'Cancel',
        disableDeviceFallback: false,
      });

      if (result.success) {
        onUnlock();
      } else {
        setAuthFailed(true);
      }
    } catch {
      setAuthFailed(true);
    } finally {
      setIsAuthenticating(false);
    }
  }, [biometricLabel, onUnlock]);

  useEffect(() => {
    // Automatically trigger native biometric prompt on mount
    authenticate();
  }, [authenticate]);

  return (
    <View style={[styles.container, { paddingTop: insets.top + Spacing[10], paddingBottom: insets.bottom + Spacing[6] }]}>
      <View style={styles.centerContent}>
        <View style={styles.logoWrap}>
          <Image source={BrandAssets.mark} style={styles.logo} resizeMode="contain" />
          <View style={styles.lockBadge}>
            <Icon name="lock-closed" size={16} color={Colors.white} />
          </View>
        </View>

        <Text style={styles.title}>Eturf is Locked</Text>
        <Text style={styles.subtitle}>
          Scan your {biometricLabel} to securely access your venue account and bookings.
        </Text>

        {authFailed && (
          <View style={styles.errorBanner}>
            <Icon name="alert-circle-outline" size={16} color="#DC2626" />
            <Text style={styles.errorText}>Authentication cancelled or failed.</Text>
          </View>
        )}

        <TouchableOpacity
          style={styles.unlockButton}
          activeOpacity={0.85}
          onPress={authenticate}
          disabled={isAuthenticating}
        >
          {isAuthenticating ? (
            <ActivityIndicator size="small" color={Colors.white} />
          ) : (
            <>
              <Icon
                name={Platform.OS === 'ios' ? 'scan-outline' : 'finger-print-outline'}
                size={22}
                color={Colors.white}
              />
              <Text style={styles.unlockButtonText}>Unlock with {biometricLabel}</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {onSignOut && (
        <TouchableOpacity
          style={styles.signOutButton}
          activeOpacity={0.7}
          onPress={onSignOut}
        >
          <Text style={styles.signOutText}>Sign Out of Account</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Colors.pageBg,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing[6],
    zIndex: 99999,
    elevation: 999,
  },
  centerContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    maxWidth: 340,
  },
  logoWrap: {
    position: 'relative',
    marginBottom: Spacing[6],
  },
  logo: {
    width: 88,
    height: 88,
    borderRadius: BorderRadius['2xl'],
  },
  lockBadge: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    backgroundColor: Colors.primary,
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.pageBg,
  },
  title: {
    fontFamily: Typography.Fonts.displayBold,
    fontSize: Typography.fontSize['2xl'],
    color: Colors.textPrimary,
    marginBottom: Spacing[2],
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: Typography.fontSize.sm,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: Spacing[6],
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: BorderRadius.lg,
    paddingHorizontal: Spacing[3],
    paddingVertical: Spacing[2],
    marginBottom: Spacing[4],
  },
  errorText: {
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: Typography.fontSize.xs,
    color: '#DC2626',
  },
  unlockButton: {
    width: '100%',
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.xl,
    paddingVertical: Spacing[4],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing[2],
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
  unlockButtonText: {
    fontFamily: Typography.Fonts.bodyBold,
    fontSize: Typography.fontSize.base,
    color: Colors.white,
  },
  signOutButton: {
    paddingVertical: Spacing[3],
    paddingHorizontal: Spacing[6],
  },
  signOutText: {
    fontFamily: Typography.Fonts.bodySemiBold,
    fontSize: Typography.fontSize.sm,
    color: Colors.textTertiary,
  },
});
