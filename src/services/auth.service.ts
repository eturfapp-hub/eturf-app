import api from './api';
import { MOCK_MODE } from '../config';
import { currentUser } from './mockData';
import { useAuthStore, type AuthUser } from '../store/authStore';

/** Maps a backend Mongo user document to the shape authStore expects. */
export function mapBackendUser(u: any): AuthUser {
  return {
    _id: u._id,
    uid: u._id,
    phone: u.phone ?? '',
    name: u.name ?? '',
    profilePhoto: u.avatar?.url,
    role: u.role,
    city: u.city,
    referralCode: u.referralCode ?? '',
    totalPoints: u.totalPoints ?? 0,
    totalBookings: u.totalBookings ?? 0,
    // Backend removed the standalone hasOwnerAccount field — owner status is role === 'owner' now.
    hasOwnerAccount: u.role === 'owner',
    isVerified: u.isVerified ?? false,
  };
}

export const AuthService = {
  async sendEmailOTP(email: string): Promise<void> {
    if (MOCK_MODE) return;
    await api.post('/auth/send-otp', { email });
  },

  async verifyEmailOTP(email: string, otp: string): Promise<{ user: AuthUser; role: string; isNewUser: boolean }> {
    if (MOCK_MODE) {
      return {
        user: { ...currentUser, _id: 'mock-user-id', hasOwnerAccount: true },
        role: currentUser.role,
        isNewUser: false,
      };
    }
    const res = await api.post('/auth/verify-otp', { email, otp });
    const { user, role, token, isNewUser } = res.data;
    useAuthStore.getState().setToken(token);
    return { user: mapBackendUser(user), role, isNewUser };
  },

  async signOut(): Promise<void> {
    if (!MOCK_MODE) {
      try {
        await api.post('/auth/logout');
      } catch {
        /* non-fatal */
      }
    }
    useAuthStore.getState().logout();
  },

  async updateFcmToken(fcmToken: string, deviceName?: string, deviceType?: 'ios' | 'android' | 'web'): Promise<void> {
    if (MOCK_MODE) return;
    await api.put('/auth/fcm-token', { fcmToken, deviceName, deviceType });
  },
};
