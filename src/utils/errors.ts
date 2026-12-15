/**
 * Turns anything thrown by the API layer into text safe to show a user.
 * ApiError (services/api.ts) already carries a readable message (server message, "no connection",
 * or "timed out"), so prefer it over a generic fallback.
 */
export function errorMessage(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  const msg = (err as { message?: unknown } | null | undefined)?.message;
  return typeof msg === 'string' && msg.trim() ? msg : fallback;
}
