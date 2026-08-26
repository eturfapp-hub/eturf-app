import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MOCK_MODE } from '../config';
import { currentUser } from '../services/mockData';
import type { UserRole } from '../types/models';

export interface AuthUser {
  _id: string;
  uid: string;
  phone: string;
  name: string;
  profilePhoto?: string;
  role: UserRole;
  city?: string;
  referralCode: string;
  totalPoints: number;
  totalBookings: number;
  hasOwnerAccount: boolean;
  isVerified: boolean;
}

interface AuthState {
  user: AuthUser | null;
  token: string | null;
  role: UserRole | null;
  isLoggedIn: boolean;
  isLoading: boolean;
  hasOwnerAccount: boolean;

  setUser: (user: AuthUser) => void;
  setToken: (token: string) => void;
  setRole: (role: UserRole) => void;
  setLoading: (loading: boolean) => void;
  setHasOwnerAccount: (value: boolean) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      role: null,
      isLoggedIn: false,
      isLoading: false,
      hasOwnerAccount: false,

      setUser: (user) =>
        set({ user, isLoggedIn: true, role: user.role, hasOwnerAccount: user.hasOwnerAccount }),
      setToken: (token) => set({ token }),
      setRole: (role) => set({ role }),
      setLoading: (isLoading) => set({ isLoading }),
      setHasOwnerAccount: (hasOwnerAccount) => set({ hasOwnerAccount }),
      logout: () => set({ user: null, token: null, role: null, isLoggedIn: false, hasOwnerAccount: false }),
    }),
    {
      name: 'auth-store',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        role: state.role,
        isLoggedIn: state.isLoggedIn,
        hasOwnerAccount: state.hasOwnerAccount,
      }),
    }
  )
);

if (MOCK_MODE) {
  // Static/offline mode: start logged in as the mock user so every screen renders.
  useAuthStore.setState({
    user: {
      _id: 'mock-user-id',
      uid: currentUser.uid,
      phone: currentUser.phone,
      name: currentUser.name,
      city: currentUser.city,
      role: currentUser.role,
      referralCode: currentUser.referralCode,
      totalPoints: currentUser.totalPoints,
      totalBookings: currentUser.totalBookings,
      hasOwnerAccount: true,
      isVerified: true,
    },
    token: 'mock-token',
    role: currentUser.role,
    isLoggedIn: true,
    hasOwnerAccount: true,
  });
}
