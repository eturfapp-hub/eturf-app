import { create } from 'zustand';
import { DataService } from '../services/data.service';
import { useAuthStore } from './authStore';
import { staffCan, type StaffAssignmentAccess, type StaffPermission } from '../utils/staffAccess';

export type { StaffAssignmentAccess, StaffPermission };

interface StaffAccessState {
  assignments: StaffAssignmentAccess[];
  loaded: boolean;
  loadError: string | null;
  /** Loads what the signed-in staff member may do. Owners are not assigned to anything and need no call. */
  load: () => Promise<void>;
  reset: () => void;
}

/**
 * What a STAFF member may do, per venue (ET-052). It only decides what the app SHOWS; the server enforces every
 * rule again on each request, so a hidden screen is a convenience and never the protection.
 */
export const useStaffAccessStore = create<StaffAccessState>((set) => ({
  assignments: [],
  loaded: false,
  loadError: null,
  load: async () => {
    try {
      const assignments = await DataService.getStaffAccess();
      set({ assignments, loaded: true, loadError: null });
    } catch (e) {
      // Fail closed: until this loads, a staff member is shown the minimum.
      set({ assignments: [], loaded: false, loadError: (e as { message?: string })?.message ?? 'Could not load your access.' });
    }
  },
  reset: () => set({ assignments: [], loaded: false, loadError: null }),
}));

/**
 * Owners (and admins) can do everything the owner panel offers. Staff can do only what an assignment grants;
 * while their access is still loading (or failed to load) they can do nothing.
 */
export function useAccess() {
  const role = useAuthStore((s) => s.user?.role);
  const assignments = useStaffAccessStore((s) => s.assignments);
  const loaded = useStaffAccessStore((s) => s.loaded);
  const isStaff = role === 'staff';
  return {
    isStaff,
    loaded: !isStaff || loaded,
    can: (permission: StaffPermission, venueId?: string) => !isStaff || staffCan(assignments, permission, venueId),
    /** Owner-only areas: payouts, security, staff management, business and tax details, creating venues. */
    isOwner: !isStaff,
  };
}
