import { create } from 'zustand';
import type { User, UserRole } from '../types/models';
import { currentUser } from '../services/mockData';

interface AuthState {
  user:           User | null;
  role:           UserRole | null;
  isLoggedIn:     boolean;
  isLoading:      boolean;
  hasOwnerAccount:boolean;   // completed owner onboarding → can switch dashboards

  // Actions
  setUser:           (user: User) => void;
  setRole:           (role: UserRole) => void;
  setLoading:        (loading: boolean) => void;
  setHasOwnerAccount:(value: boolean) => void;
  loginAsPlayer:     () => void;   // demo shortcut from auth flow
  logout:            () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user:            null,
  role:            null,
  isLoggedIn:      false,
  isLoading:       false,
  hasOwnerAccount: false,

  setUser: (user) => set({ user, isLoggedIn: true, role: user.role }),
  setRole: (role) => set({ role }),
  setLoading: (isLoading) => set({ isLoading }),
  setHasOwnerAccount: (hasOwnerAccount) => set({ hasOwnerAccount }),
  loginAsPlayer: () => set({ user: currentUser, isLoggedIn: true, role: 'player' }),
  logout: () => set({ user: null, role: null, isLoggedIn: false, hasOwnerAccount: false }),
}));
