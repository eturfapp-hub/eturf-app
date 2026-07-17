/**
 * Bangladeshi mobile number helpers.
 * Local format after the +880 country code: 1XXXXXXXXX (10 digits),
 * where the operator prefix is 013–019.
 */

/** Strips non-digits, a leading country code (880), and a leading 0; caps at 10 digits. */
export function normalizeBDPhone(raw: string): string {
  let digits = raw.replace(/\D/g, '');
  if (digits.startsWith('880')) digits = digits.slice(3);
  if (digits.startsWith('0')) digits = digits.slice(1);
  return digits.slice(0, 10);
}

/** True when `local` is a complete, valid BD mobile number (without +880 or leading 0). */
export function isValidBDPhone(local: string): boolean {
  return /^1[3-9]\d{8}$/.test(local);
}

/** Inline error for a normalized local number, or null while the input is empty or still plausible. */
export function getBDPhoneError(local: string): string | null {
  if (!local) return null;
  if (!local.startsWith('1')) return 'Mobile numbers start with 1 (e.g. 17XX XXXXXX)';
  if (local.length >= 2 && !/^1[3-9]/.test(local)) return 'Enter a valid operator code (013–019)';
  if (local.length === 10 && !isValidBDPhone(local)) return 'Enter a valid Bangladeshi mobile number';
  return null;
}
