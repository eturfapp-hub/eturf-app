import React, { useEffect, useState, useRef, useCallback } from 'react';
import { View, ActivityIndicator, StyleSheet, AppState, type AppStateStatus, Platform } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LocalAuthentication from 'expo-local-authentication';
import type { RootStackParamList } from '../types/navigation';
import { useAuthStore, isOwnerRole } from '../store/authStore';
import { useNotificationStore } from '../store/notificationStore';
import {
  reconnectSocketWithAuth,
  onNewNotification,
  onSocketConnect,
  disconnectSocket,
} from '../services/socket';
import { registerForPushNotificationsAsync } from '../services/pushNotifications';
import { DataService } from '../services/data.service';
import { AuthService, mapBackendUser } from '../services/auth.service';
import { Colors } from '../theme/colors';
import { MOCK_MODE } from '../config';
import BiometricLockScreen from '../components/security/BiometricLockScreen';
import { InAppNotificationBanner } from '../components/shared/InAppNotificationBanner';
import type { Notification as NotifModel } from '../types/models';

import AuthNavigator   from './AuthNavigator';
import PlayerNavigator from './PlayerNavigator';
import OwnerNavigator  from './OwnerNavigator';

const Root = createNativeStackNavigator<RootStackParamList>();
const BIOMETRIC_STORAGE_KEY = '@eturf_biometric_enabled';

export default function RootNavigator() {
  const { isLoggedIn, role, token, isHydrated, setUser, setRole } = useAuthStore();

  // Biometric App Lock States
  const [isBiometricEnabled, setIsBiometricEnabled] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [biometricLabel, setBiometricLabel] = useState(Platform.OS === 'ios' ? 'Face ID' : 'Biometrics');
  const [bannerNotif, setBannerNotif] = useState<NotifModel | null>(null);
  const appState = useRef<AppStateStatus>(AppState.currentState);

  // Check biometric capability & user preference
  const checkBiometricPreference = useCallback(async () => {
    try {
      const enabled = await AsyncStorage.getItem(BIOMETRIC_STORAGE_KEY);
      if (enabled === 'true') {
        const hasHardware = await LocalAuthentication.hasHardwareAsync();
        const isEnrolled = await LocalAuthentication.isEnrolledAsync();

        if (hasHardware && isEnrolled) {
          setIsBiometricEnabled(true);

          const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
          if (types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
            setBiometricLabel('Face ID');
          } else if (types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
            setBiometricLabel(Platform.OS === 'ios' ? 'Touch ID' : 'Fingerprint');
          }

          // If user is currently logged in, lock screen upon launch
          if (useAuthStore.getState().isLoggedIn) {
            setIsLocked(true);
          }
        } else {
          setIsBiometricEnabled(false);
          setIsLocked(false);
        }
      } else {
        setIsBiometricEnabled(false);
        setIsLocked(false);
      }
    } catch {
      setIsBiometricEnabled(false);
      setIsLocked(false);
    }
  }, []);

  useEffect(() => {
    checkBiometricPreference();

    // AppState listener: When returning from background, re-lock the app if biometrics are enabled
    const subscription = AppState.addEventListener('change', async (nextState) => {
      if (appState.current.match(/inactive|background/) && nextState === 'active') {
        const enabled = await AsyncStorage.getItem(BIOMETRIC_STORAGE_KEY);
        if (enabled === 'true' && useAuthStore.getState().isLoggedIn) {
          setIsLocked(true);
        }
        const authState = useAuthStore.getState();
        if (!MOCK_MODE && authState.isLoggedIn && authState.token) {
          useNotificationStore
            .getState()
            .fetchNotifications(isOwnerRole(authState.role), true);
        }
      }
      appState.current = nextState;
    });

    return () => {
      subscription.remove();
    };
  }, [checkBiometricPreference]);

  // Background role identification & profile sync on startup for authenticated sessions
  useEffect(() => {
    if (MOCK_MODE || !isLoggedIn || !token) return;

    let isMounted = true;
    DataService.getCurrentUser()
      .then((serverUser) => {
        if (!isMounted || !serverUser) return;
        const mapped = mapBackendUser(serverUser);
        if (isOwnerRole(mapped.role)) {
          setUser(mapped);
          setRole('owner');
        } else {
          setUser(mapped);
        }
      })
      .catch(() => {
        // A 401 is handled globally by the API client (session cleared, user returned to login).
      });

    return () => {
      isMounted = false;
    };
  }, [isLoggedIn, token]);

  // Realtime notification socket + initial/reconnect sync
  useEffect(() => {
    if (MOCK_MODE) return;
    if (!isLoggedIn || !token) {
      disconnectSocket();
      useNotificationStore.getState().reset();
      return;
    }

    const ownerMode = isOwnerRole(role);
    reconnectSocketWithAuth();
    registerForPushNotificationsAsync();
    useNotificationStore.getState().fetchNotifications(ownerMode, true);

    const unsubNotif = onNewNotification((notif) => {
      useNotificationStore.getState().prependNotification(notif);
      setBannerNotif(notif);
    });
    const unsubConnect = onSocketConnect(() => {
      useNotificationStore.getState().fetchNotifications(ownerMode, true);
    });

    return () => {
      unsubNotif();
      unsubConnect();
    };
  }, [isLoggedIn, token, role]);

  if (!isHydrated) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  const isOwner = isLoggedIn && isOwnerRole(role);

  return (
    <View style={styles.rootContainer}>
      <Root.Navigator screenOptions={{ headerShown: false, animation: 'fade' }}>
        {isOwner ? (
          <Root.Screen name="Owner"  component={OwnerNavigator} />
        ) : (
          <Root.Screen name="Player" component={PlayerNavigator} />
        )}
        {!isLoggedIn && (
          <Root.Screen
            name="Auth"
            component={AuthNavigator}
            options={{ animation: 'slide_from_bottom' }}
          />
        )}
      </Root.Navigator>

      {/* Live In-App Notification Banner */}
      <InAppNotificationBanner
        notification={bannerNotif}
        onDismiss={() => setBannerNotif(null)}
      />

      {/* Biometric App Lock Screen Overlay */}
      {isLoggedIn && isBiometricEnabled && isLocked && (
        <BiometricLockScreen
          biometricLabel={biometricLabel}
          onUnlock={() => setIsLocked(false)}
          onSignOut={() => {
            setIsLocked(false);
            AuthService.signOut();
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  rootContainer: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.pageBg,
  },
});
