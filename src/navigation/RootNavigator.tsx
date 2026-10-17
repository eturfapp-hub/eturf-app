import React, { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types/navigation';
import { useAuthStore, isOwnerRole } from '../store/authStore';
import { DataService } from '../services/data.service';
import { AuthService, mapBackendUser } from '../services/auth.service';
import { Colors } from '../theme/colors';
import { MOCK_MODE } from '../config';

import AuthNavigator   from './AuthNavigator';
import PlayerNavigator from './PlayerNavigator';
import OwnerNavigator  from './OwnerNavigator';

const Root = createNativeStackNavigator<RootStackParamList>();

export default function RootNavigator() {
  const { isLoggedIn, role, token, isHydrated, setUser, setRole } = useAuthStore();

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
      .catch((err: any) => {
        if (err?.response?.status === 401) {
          AuthService.signOut();
        }
      });

    return () => {
      isMounted = false;
    };
  }, [isLoggedIn, token]);

  if (!isHydrated) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  const isOwner = isLoggedIn && isOwnerRole(role);

  return (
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
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.pageBg,
  },
});

