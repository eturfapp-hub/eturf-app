import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';

// Firebase Console → Project Settings → General → Your apps → Web app
const firebaseConfig = {
  apiKey:            'YOUR_API_KEY',
  authDomain:        'turf-b2bd5.firebaseapp.com',
  projectId:         'turf-b2bd5',
  storageBucket:     'turf-b2bd5.appspot.com',
  messagingSenderId: 'YOUR_SENDER_ID',
  appId:             'YOUR_APP_ID',
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const firebaseAuth = getAuth(app);
export { app };
