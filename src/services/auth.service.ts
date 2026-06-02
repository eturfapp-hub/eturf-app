/**
 * Authentication service — placeholder.
 * All methods return mock data until Firebase is connected.
 */
import type { User } from '../types/models';
import { FIREBASE_READY } from './firebase';

export const AuthService = {
  /**
   * Send OTP to phone number.
   * TODO: Replace with Firebase Phone Auth
   */
  async sendOTP(phone: string): Promise<void> {
    if (FIREBASE_READY) {
      // await firebase.auth().signInWithPhoneNumber(phone)
    }
    console.log('[AuthService] sendOTP — placeholder, phone:', phone);
    return Promise.resolve();
  },

  /**
   * Verify OTP code.
   * TODO: Replace with Firebase verification
   */
  async verifyOTP(phone: string, code: string): Promise<User> {
    console.log('[AuthService] verifyOTP — placeholder, code:', code);
    // Return mock user
    return Promise.resolve({
      uid:           'mock-uid-123',
      phone,
      name:          '',
      role:          'player',
      isVerified:    true,
      isBlocked:     false,
      referralCode:  'PITCH-MOCK-01',
      totalPoints:   0,
      totalBookings: 0,
      createdAt:     new Date(),
      updatedAt:     new Date(),
    });
  },

  /**
   * Sign out current user.
   */
  async signOut(): Promise<void> {
    console.log('[AuthService] signOut — placeholder');
    return Promise.resolve();
  },
};
