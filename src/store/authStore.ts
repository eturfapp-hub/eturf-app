import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { secureAuthStorage } from '../services/secureSession';
import { MOCK_MODE } from '../config';
import { currentUser } from '../services/mockData';
import type { UserRole } from '../types/models';

export interface AuthUser {
  _id: string;
  uid: string;
  phone: string;
  name: string;
  email?: string;
  profilePhoto?: string;
  role: UserRole;
  city?: string;
  referralCode: string;
  totalPoints: number;
  totalBookings: number;
  hasOwnerAccount: boolean;
  isVerified: boolean;
  biometricEnabled?: boolean;
}

export const isOwnerRole = (role?: UserRole | null): boolean =>
  role === 'owner' || role === 'staff';

interface AuthState {
  user: AuthUser | null;
  token: string | null;
  /** Rotating refresh token; kept in the OS keychain alongside `token` (see secureSession.ts). */
  refreshToken: string | null;
  role: UserRole | null;
  isLoggedIn: boolean;
  isLoading: boolean;
  isHydrated: boolean;
  hasOwnerAccount: boolean;

  setUser: (user: AuthUser) => void;
  setToken: (token: string, refreshToken?: string | null) => void;
  setRole: (role: UserRole) => void;
  setLoading: (loading: boolean) => void;
  setHydrated: (isHydrated: boolean) => void;
  setHasOwnerAccount: (value: boolean) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      refreshToken: null,
      role: null,
      isLoggedIn: false,
      isLoading: false,
      isHydrated: MOCK_MODE,
      hasOwnerAccount: false,

      setUser: (user) => {
        const isOwner = isOwnerRole(user.role);
        set({
          user,
          isLoggedIn: true,
          role: isOwner ? 'owner' : (user.role ?? 'player'),
          hasOwnerAccount: isOwner || user.hasOwnerAccount,
        });
      },
      setToken: (token, refreshToken) =>
        set(refreshToken === undefined ? { token } : { token, refreshToken }),
      setRole: (role) => set({ role }),
      setLoading: (isLoading) => set({ isLoading }),
      setHydrated: (isHydrated) => set({ isHydrated }),
      setHasOwnerAccount: (hasOwnerAccount) => set({ hasOwnerAccount }),
      logout: () => set({ user: null, token: null, refreshToken: null, role: null, isLoggedIn: false, hasOwnerAccount: false }),
    }),
    {
      name: 'auth-store',
      storage: createJSONStorage(() => secureAuthStorage),
      onRehydrateStorage: () => (state) => {
        if (state) {
          // If authenticated user is an owner, prioritize owner panel first
          if (isOwnerRole(state.user?.role)) {
            state.role = 'owner';
            state.hasOwnerAccount = true;
          }
          state.setHydrated(true);
        }
      },
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        refreshToken: state.refreshToken,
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
    refreshToken: null,
    role: currentUser.role,
    isLoggedIn: true,
    hasOwnerAccount: true,
  });
}
