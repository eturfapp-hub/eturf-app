import {
  signInWithPhoneNumber,
  ConfirmationResult,
  signOut,
  ApplicationVerifier,
} from 'firebase/auth';
import { firebaseAuth } from './firebase';
import api from './api';

let _confirmation: ConfirmationResult | null = null;

export const AuthService = {
  async sendOTP(phone: string, recaptchaVerifier: ApplicationVerifier): Promise<void> {
    _confirmation = await signInWithPhoneNumber(firebaseAuth, phone, recaptchaVerifier);
  },

  async verifyOTP(code: string): Promise<{ user: any; role: string }> {
    if (!_confirmation) throw new Error('No pending OTP — call sendOTP first');
    await _confirmation.confirm(code);
    _confirmation = null;

    // Firebase ID token is now available — POST to our backend to upsert the user in MongoDB
    const res = await api.post('/auth/verify-otp');
    return res.data; // { user, role }
  },

  async signOut(): Promise<void> {
    try {
      await api.post('/auth/logout');
    } catch { /* non-fatal */ }
    await signOut(firebaseAuth);
  },

  async updateFcmToken(fcmToken: string, deviceName?: string, deviceType?: 'ios' | 'android' | 'web'): Promise<void> {
    await api.put('/auth/fcm-token', { fcmToken, deviceName, deviceType });
  },
};
