/**
 * Helpers for the Friends screen (kept free of React so they can be unit-tested).
 * The code shape mirrors the backend's referral codes: PITCH-XXXX-XX (no 0, 1, I, O).
 */

const REFERRAL_CODE = /^PITCH-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{2}$/;

/**
 * Turns what a person typed or pasted into the canonical code: upper case, no stray spaces, and the dashes put back
 * if they were left out ("pitchab3d7k" -> "PITCH-AB3D-7K"). It does not decide validity; use isReferralCode for that.
 */
export function normaliseReferralCode(raw: string): string {
  const compact = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const m = /^PITCH([A-Z0-9]{4})([A-Z0-9]{2})$/.exec(compact);
  return m ? `PITCH-${m[1]}-${m[2]}` : raw.trim().toUpperCase();
}

export function isReferralCode(code: string): boolean {
  return REFERRAL_CODE.test(code);
}

/** "Active now", "Active 12m ago", "Active 3h ago", "Last active 4d ago"; empty when we know nothing. */
export function lastActiveLabel(lastSeen: string | undefined, now: number = Date.now()): string {
  if (!lastSeen) return '';
  const t = Date.parse(lastSeen);
  if (Number.isNaN(t)) return '';
  const mins = Math.floor((now - t) / 60000);
  if (mins < 10) return 'Active now'; // also covers a device clock slightly ahead (negative minutes)
  if (mins < 60) return `Active ${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `Active ${hours}h ago`;
  return `Last active ${Math.floor(hours / 24)}d ago`;
}
