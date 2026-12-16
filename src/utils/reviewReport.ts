/** Reporting a review photo (moderation). The reasons mirror the server's list; the server decides what happens next. */
export const REVIEW_REPORT_REASONS = [
  { value: 'inappropriate', label: 'Inappropriate or offensive' },
  { value: 'not_this_venue', label: 'Not this venue' },
  { value: 'personal_info', label: 'Shows personal information' },
  { value: 'spam', label: 'Spam or advertising' },
  { value: 'other', label: 'Something else' },
] as const;

export type ReviewReportReason = (typeof REVIEW_REPORT_REASONS)[number]['value'];

/**
 * What to tell the person when reporting failed. A second report of the same photo is not an error worth alarming
 * anyone about (409 ALREADY_REPORTED); everything else shows the server's own reason.
 */
export function reportErrorMessage(err: unknown): string {
  const e = err as { status?: number; code?: string; message?: unknown } | null | undefined;
  if (e?.status === 409 || e?.code === 'ALREADY_REPORTED') return 'You already reported this photo. Thank you.';
  if (e?.status === 401) return 'Please sign in to report a photo.';
  const msg = typeof e?.message === 'string' ? e.message.trim() : '';
  return msg || 'Could not send your report. Please try again.';
}

/** Only someone signed in, who did not write the review, can report one of its photos. */
export function canReportPhoto(opts: { isLoggedIn: boolean; viewerId?: string | null; reviewAuthorId?: string | null }): boolean {
  if (!opts.isLoggedIn) return false;
  if (opts.viewerId && opts.reviewAuthorId && opts.viewerId === opts.reviewAuthorId) return false;
  return true;
}
