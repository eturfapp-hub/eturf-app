/**
 * Pure input validators for the forms that collect identity and payout data.
 *
 * The server stays the authority (it re-validates everything); these checks give the user
 * an immediate, specific message and stop obviously wrong values leaving the device.
 * Every function takes the raw text from the field and returns either a normalised value or
 * a human-readable error, so a screen never has to build its own regex.
 */
import { isValidBDPhone } from './phoneValidation';

export type Checked<T = string> = { ok: true; value: T } | { ok: false; error: string };

const ok = <T,>(value: T): Checked<T> => ({ ok: true, value });
const bad = (error: string): Checked<never> => ({ ok: false, error });

// Practical (not RFC-complete) shape check: one @, a dotted domain, no spaces. The server
// sends a verification code to the address, which is the real proof it exists.
const EMAIL_RE = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;

export function checkEmail(raw: string): Checked {
  const value = raw.trim().toLowerCase();
  if (!value) return bad('Enter your email address.');
  if (value.length > 254 || !EMAIL_RE.test(value)) return bad('Enter a valid email address.');
  return ok(value);
}

/** Bangladeshi mobile number, accepted as 01XXXXXXXXX, 1XXXXXXXXX or +8801XXXXXXXXX. Returns the local 10 digits. */
export function checkBDPhone(raw: string): Checked {
  // Not normalizeBDPhone(): that caps at 10 digits for as-you-type input, which would silently
  // turn an over-long entry into a different, valid-looking number.
  let digits = raw.replace(/\D/g, '');
  if (digits.startsWith('880')) digits = digits.slice(3);
  if (digits.startsWith('0')) digits = digits.slice(1);
  if (!digits) return bad('Enter a mobile number.');
  if (!isValidBDPhone(digits)) return bad('Enter a valid Bangladeshi mobile number (e.g. 017XXXXXXXX).');
  return ok(digits);
}

/** Mobile-financial-service wallets (bKash, Nagad, Rocket…) are keyed by a BD mobile number. */
export const checkMfsNumber = checkBDPhone;

/** Person or account-holder name: letters (any script), spaces and . ' - only; digits and symbols are rejected. */
export function checkPersonName(raw: string, label = 'Name'): Checked {
  const value = raw.replace(/\s+/g, ' ').trim();
  if (value.length < 2) return bad(`${label} must be at least 2 characters.`);
  if (value.length > 80) return bad(`${label} is too long.`);
  if (!/^[\p{L}][\p{L}\p{M} .'-]*$/u.test(value)) return bad(`${label} can only contain letters, spaces and . ' -`);
  return ok(value);
}

/** Bank account numbers are digits only. Separators people type (spaces, dashes) are stripped. */
export function checkBankAccountNumber(raw: string): Checked {
  const value = raw.replace(/[\s-]/g, '');
  if (!value) return bad('Enter the account number.');
  if (!/^\d+$/.test(value)) return bad('Account numbers contain digits only.');
  if (value.length < 6 || value.length > 20) return bad('Account numbers are 6 to 20 digits long.');
  return ok(value);
}

/** Bangladesh Bank routing numbers are exactly 9 digits. Optional: an empty value is accepted as "none". */
export function checkRoutingNumber(raw: string): Checked<string | undefined> {
  const value = raw.replace(/[\s-]/g, '');
  if (!value) return ok(undefined);
  if (!/^\d{9}$/.test(value)) return bad('A routing number is exactly 9 digits.');
  return ok(value);
}

/** Bangladesh national ID: 10 digits (smart card), 13 (legacy) or 17 (legacy with birth year). */
export function checkNid(raw: string): Checked {
  const value = raw.replace(/[\s-]/g, '');
  if (!value) return bad('Enter your NID number.');
  if (!/^\d+$/.test(value)) return bad('An NID number contains digits only.');
  if (![10, 13, 17].includes(value.length)) return bad('An NID number has 10, 13 or 17 digits.');
  return ok(value);
}

/** One-time codes sent by the server are always 6 digits. */
export function checkOtp(raw: string): Checked {
  const value = raw.replace(/\s/g, '');
  if (!/^\d{6}$/.test(value)) return bad('Enter the 6-digit code.');
  return ok(value);
}

/** A MongoDB ObjectId in its 24-hex-character form, the only shape the API issues for venue ids. */
export function isObjectId(raw: unknown): raw is string {
  return typeof raw === 'string' && /^[0-9a-fA-F]{24}$/.test(raw);
}

/**
 * Deep-link guard. Only `v/<24-hex id>` (optionally with a trailing slash or query string) may
 * reach the venue screen; anything else, including encoded path segments or traversal attempts,
 * is rejected before it can be interpolated into an API URL.
 */
export function isSafeVenueLinkPath(path: string): boolean {
  const m = /^\/?v\/([^/?#]*)\/?(?:[?#].*)?$/.exec(path);
  return !!m && isObjectId(m[1]);
}
