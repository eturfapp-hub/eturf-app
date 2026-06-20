import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: 'AIzaSyATAKdOT54MZsleHZOMDmFWKPZgqJ-aki8',
  authDomain: 'turf-b2bd5.firebaseapp.com',
  projectId: 'turf-b2bd5',
  storageBucket: 'turf-b2bd5.firebasestorage.app',
  messagingSenderId: '587392130461',
  appId: '1:587392130461:web:bd3ad1e1b3dce6f5f56374',
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const firebaseAuth = getAuth(app);
export { app };
