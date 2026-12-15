import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer, getStateFromPath } from '@react-navigation/native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StyleSheet } from 'react-native';
import {
  useFonts,
  SpaceGrotesk_300Light,
  SpaceGrotesk_400Regular,
  SpaceGrotesk_500Medium,
  SpaceGrotesk_600SemiBold,
  SpaceGrotesk_700Bold,
} from '@expo-google-fonts/space-grotesk';
import {
  Manrope_400Regular,
  Manrope_500Medium,
  Manrope_600SemiBold,
  Manrope_700Bold,
  Manrope_800ExtraBold,
} from '@expo-google-fonts/manrope';
import type { LinkingOptions } from '@react-navigation/native';
import RootNavigator from './src/navigation/RootNavigator';
import type { RootStackParamList } from './src/types/navigation';
import { isSafeVenueLinkPath } from './src/utils/inputValidation';
import { ErrorBoundary } from './src/components/shared/ErrorBoundary';
import { installGlobalHandlers } from './src/utils/monitoring';

// Record uncaught JavaScript errors (ET-028). The previous handler still runs afterwards.
installGlobalHandlers();

// Deep links: eturf://v/<id> and https://eturf.app/v/<id> both route to GroundDetails.
// Only reachable while the Player stack is mounted (i.e. logged in) — a link opened while
// logged out just lands on the normal Auth flow rather than queuing for after login.
// Nested screen configs aren't representable in RootStackParamList's flat shape, hence the `as any`.
// The venue id is interpolated into an API URL, so a link is only followed when the id is a plain
// 24-hex ObjectId. Anything else (traversal, encoded slashes, junk) is dropped and the app just opens.
const linking: LinkingOptions<RootStackParamList> = {
  prefixes: ['eturf://', 'https://eturf.app'],
  getStateFromPath: (path, options) => (isSafeVenueLinkPath(path) ? getStateFromPath(path, options) : undefined),
  config: {
    screens: {
      Player: {
        screens: {
          HomeTab: {
            screens: {
              GroundDetails: 'v/:venueId',
            },
          },
        },
      } as any,
    },
  },
};

export default function App() {
  // Load custom fonts in the background. We do NOT block rendering on this —
  // text falls back to the system font for the brief moment before they load.
  useFonts({
    SpaceGrotesk_300Light,
    SpaceGrotesk_400Regular,
    SpaceGrotesk_500Medium,
    SpaceGrotesk_600SemiBold,
    SpaceGrotesk_700Bold,
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
    Manrope_800ExtraBold,
  });

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <ErrorBoundary>
          <NavigationContainer linking={linking}>
            <StatusBar style="dark" />
            <RootNavigator />
          </NavigationContainer>
        </ErrorBoundary>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
