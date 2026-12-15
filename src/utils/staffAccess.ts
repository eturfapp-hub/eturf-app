export type StaffPermission =
  | 'manage_profile'
  | 'manage_pitches'
  | 'request_pricing'
  | 'view_financials'
  | 'manage_reviews'
  | 'manage_promotions';

export interface StaffAssignmentAccess {
  venueId: string;
  venueName: string;
  permissions: StaffPermission[];
}

/**
 * Pure rule: does any of the staff member's assignments grant `permission` (for `venueId`, when given)?
 * With no assignments (not loaded yet, or none active) the answer is always false: staff fail closed.
 */
export function staffCan(assignments: StaffAssignmentAccess[], permission: StaffPermission, venueId?: string): boolean {
  return assignments.some((a) => (!venueId || a.venueId === venueId) && a.permissions.includes(permission));
}
