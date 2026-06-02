/**
 * Firebase initialisation — placeholder.
 * Will be wired up in the backend integration phase.
 * 
 * Steps when ready:
 *   1. Install: expo install @react-native-firebase/app @react-native-firebase/auth @react-native-firebase/firestore
 *   2. Add google-services.json (Android) and GoogleService-Info.plist (iOS)
 *   3. Replace this file with the real initialisation code
 */

// TODO: Replace with real Firebase config
export const firebaseConfig = {
  apiKey:            'YOUR_API_KEY',
  authDomain:        'YOUR_PROJECT.firebaseapp.com',
  projectId:         'YOUR_PROJECT_ID',
  storageBucket:     'YOUR_PROJECT.appspot.com',
  messagingSenderId: 'YOUR_SENDER_ID',
  appId:             'YOUR_APP_ID',
};

export const FIREBASE_READY = false;  // Flip to true once wired up
