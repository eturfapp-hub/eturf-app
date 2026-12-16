/** Today's date in Bangladesh (Asia/Dhaka, UTC+6, no daylight saving) as YYYY-MM-DD, the format bookings use. */
export function todayInDhaka(now: Date = new Date()): string {
  const dhaka = new Date(now.getTime() + 6 * 60 * 60 * 1000);
  return dhaka.toISOString().slice(0, 10);
}

/**
 * Whether to offer "Check in" on a booking: a confirmed, real booking dated today that is not checked in yet. The
 * server enforces the same rules; this only decides whether the button appears.
 */
export function canCheckIn(
  b: { status: string; date: string; category?: string; checkedInAt?: unknown },
  today: string = todayInDhaka()
): boolean {
  return b.status === 'confirmed' && b.category !== 'maintenance' && b.date === today && !b.checkedInAt;
}

/** What to tell the person when check-in failed. */
export function checkInErrorMessage(err: unknown): string {
  const e = err as { code?: string; message?: unknown } | null | undefined;
  if (e?.code === 'ALREADY_CHECKED_IN') return 'This booking is already checked in.';
  if (e?.code === 'NOT_TODAY') return 'Only bookings for today can be checked in.';
  if (e?.code === 'NOT_CONFIRMED') return 'Only a confirmed booking can be checked in.';
  const m = typeof e?.message === 'string' ? e.message.trim() : '';
  return m || 'Could not check in. Please try again.';
}
