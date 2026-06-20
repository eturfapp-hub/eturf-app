import { create } from 'zustand';
import { onIdTokenChanged } from 'firebase/auth';
import { firebaseAuth } from '../services/firebase';
import type { UserRole } from '../types/models';

interface AuthUser {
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
}

interface AuthState {
  user: AuthUser | null;
  role: UserRole | null;
  isLoggedIn: boolean;
  isLoading: boolean;
  hasOwnerAccount: boolean;

  setUser: (user: AuthUser) => void;
  setRole: (role: UserRole) => void;
  setLoading: (loading: boolean) => void;
  setHasOwnerAccount: (value: boolean) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  role: null,
  isLoggedIn: false,
  isLoading: false,
  hasOwnerAccount: false,

  setUser: (user) =>
    set({ user, isLoggedIn: true, role: user.role, hasOwnerAccount: user.hasOwnerAccount }),
  setRole: (role) => set({ role }),
  setLoading: (isLoading) => set({ isLoading }),
  setHasOwnerAccount: (hasOwnerAccount) => set({ hasOwnerAccount }),
  logout: () => set({ user: null, role: null, isLoggedIn: false, hasOwnerAccount: false }),
}));

// Re-hydrate auth state when Firebase silently refreshes the token.
// If a Firebase session exists but the store is empty (e.g. app restart),
// the interceptor in api.ts will attach the fresh token automatically.
onIdTokenChanged(firebaseAuth, async (firebaseUser) => {
  if (!firebaseUser) {
    useAuthStore.getState().logout();
  }
  // User data is set explicitly after /auth/verify-otp succeeds — no action needed on token refresh.
});
