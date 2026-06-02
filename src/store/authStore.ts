import { create } from 'zustand';
import type { User, UserRole } from '../types/models';

interface AuthState {
  user:        User | null;
  role:        UserRole | null;
  isLoggedIn:  boolean;
  isLoading:   boolean;

  // Actions
  setUser:     (user: User) => void;
  setRole:     (role: UserRole) => void;
  setLoading:  (loading: boolean) => void;
  logout:      () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user:       null,
  role:       null,
  isLoggedIn: false,
  isLoading:  false,

  setUser: (user) => set({ user, isLoggedIn: true, role: user.role }),
  setRole: (role) => set({ role }),
  setLoading: (isLoading) => set({ isLoading }),
  logout: () => set({ user: null, role: null, isLoggedIn: false }),
}));
