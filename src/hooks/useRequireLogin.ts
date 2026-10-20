import { useCallback } from 'react';
import { Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAuthStore } from '../store/authStore';

/**
 * Guests can browse, but some actions need an account. Returns a guard that runs `onAllowed`
 * for logged-in users and otherwise tells the guest to sign in, with a shortcut to the Auth flow.
 */
export function useRequireLogin() {
  const navigation = useNavigation<any>();
  const isLoggedIn = useAuthStore((s) => s.isLoggedIn);

  return useCallback(
    (message: string, onAllowed: () => void) => {
      if (isLoggedIn) {
        onAllowed();
        return;
      }
      Alert.alert('Sign in required', message, [
        { text: 'Not now', style: 'cancel' },
        { text: 'Sign In', onPress: () => navigation.navigate('Auth') },
      ]);
    },
    [isLoggedIn, navigation],
  );
}
