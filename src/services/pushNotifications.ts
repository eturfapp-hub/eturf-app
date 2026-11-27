import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { DataService } from './data.service';

const DEVICE_ID_STORAGE_KEY = '@eturf_device_id';

// Suppress OS tray banner while the app is open in foreground;
// Socket.IO + InAppNotificationBanner handle foreground alerts cleanly.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: false,
    shouldShowList: false,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

async function getOrCreateDeviceId(): Promise<string> {
  const existing = await AsyncStorage.getItem(DEVICE_ID_STORAGE_KEY);
  if (existing) return existing;
  const created = `${Platform.OS}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  await AsyncStorage.setItem(DEVICE_ID_STORAGE_KEY, created);
  return created;
}

/**
 * Requests OS notification permissions, retrieves the native FCM/APNs push token,
 * and registers it with `PUT /api/v1/auth/push-token` so the backend can deliver
 * system notification-bar alerts when the app is backgrounded or closed.
 */
export async function registerForPushNotificationsAsync(): Promise<void> {
  if (Platform.OS === 'web' || !Device.isDevice) return;

  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Default',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#155C2C',
      });
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') return;

    const tokenRes = await Notifications.getDevicePushTokenAsync();
    const pushToken = typeof tokenRes.data === 'string' ? tokenRes.data : String(tokenRes.data);
    if (!pushToken) return;

    const deviceId = await getOrCreateDeviceId();
    const platform = Platform.OS === 'ios' ? 'ios' : 'android';
    const appVersion = Constants.expoConfig?.version;

    await DataService.updatePushToken({
      deviceId,
      platform,
      pushToken,
      ...(appVersion ? { appVersion } : {}),
    });
  } catch {
    // Non-fatal: Expo Go on SDK 54+ does not support remote push tokens;
    // dev/EAS builds with google-services.json will succeed.
  }
}
