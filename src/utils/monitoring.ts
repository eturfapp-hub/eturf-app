/**
 * Crash and error reporting hook (ET-028, app side). Mirrors the backend's `monitoring.ts`.
 *
 * No monitoring vendor is chosen yet, so nothing leaves the device: reports are scrubbed, kept in a small
 * in-memory ring (so a support build or a debug screen can show the latest ones) and passed to a reporter if
 * one is registered. To connect a service later (Sentry, Firebase Crashlytics, ...) call `setErrorReporter`
 * once at start-up (see docs/PRODUCTION_CONFIG.md). Nothing else in the app needs to change.
 *
 * What a report may contain: error name, a shortened message and stack, an app-chosen label and a few
 * primitive context values. Keys that look like credentials or personal data are always redacted, and
 * long digit runs, emails and bearer tokens inside text are masked.
 */

export interface ErrorReport {
  name: string;
  message: string;
  stack?: string;
  context: Record<string, string | number | boolean>;
  at: string;
}

export type ErrorReporter = (report: ErrorReport) => void;

const MAX_MESSAGE = 300;
const MAX_STACK = 2000;
const MAX_RECENT = 20;
const SENSITIVE_KEY = /token|authorization|password|secret|otp|code|phone|email|name|address|nid|account/i;

let reporter: ErrorReporter | null = null;
const recent: ErrorReport[] = [];

export function setErrorReporter(fn: ErrorReporter | null): void {
  reporter = fn;
}

/** The latest reports, newest last. Test and support-build aid only; cleared on restart. */
export function recentReports(): readonly ErrorReport[] {
  return recent.slice();
}

export function clearRecentReports(): void {
  recent.length = 0;
}

/** Masks things that must not end up in a report even when they appear inside free text. */
export function scrubText(text: string, max = MAX_MESSAGE): string {
  return text
    .replace(/Bearer\s+[A-Za-z0-9._~+/=-]+/gi, 'Bearer [redacted]')
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[email]')
    .replace(/\+?\d[\d\s-]{6,}\d/g, '[number]')
    .replace(/eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]*/g, '[jwt]')
    .slice(0, max);
}

function scrubContext(context?: Record<string, unknown>): ErrorReport['context'] {
  const out: ErrorReport['context'] = {};
  if (!context) return out;
  for (const [key, value] of Object.entries(context)) {
    if (SENSITIVE_KEY.test(key)) {
      out[key] = '[redacted]';
    } else if (typeof value === 'number' || typeof value === 'boolean') {
      out[key] = value;
    } else if (typeof value === 'string') {
      out[key] = scrubText(value, 200);
    }
    // objects, arrays and functions are dropped on purpose: they can hold anything
  }
  return out;
}

/** Records an error. Never throws, whatever the reporter does. */
export function captureException(err: unknown, context?: Record<string, unknown>): void {
  try {
    const e = err as { name?: unknown; message?: unknown; stack?: unknown } | null | undefined;
    const report: ErrorReport = {
      name: typeof e?.name === 'string' ? e.name : 'Error',
      message: scrubText(typeof e?.message === 'string' ? e.message : String(err)),
      stack: typeof e?.stack === 'string' ? scrubText(e.stack, MAX_STACK) : undefined,
      context: scrubContext(context),
      at: new Date().toISOString(),
    };
    recent.push(report);
    if (recent.length > MAX_RECENT) recent.shift();
    reporter?.(report);
  } catch {
    // reporting must never take the app down
  }
}

interface GlobalErrorUtils {
  getGlobalHandler?: () => (error: unknown, isFatal?: boolean) => void;
  setGlobalHandler?: (handler: (error: unknown, isFatal?: boolean) => void) => void;
}

let installed = false;

/**
 * Captures uncaught JavaScript errors (the React Native global handler) and then lets the previous handler
 * run, so the red box in development and the normal crash behaviour in release are unchanged.
 * Safe to call more than once. `errorUtils` is injectable for tests.
 */
export function installGlobalHandlers(errorUtils: GlobalErrorUtils | undefined = (globalThis as { ErrorUtils?: GlobalErrorUtils }).ErrorUtils): void {
  if (installed || !errorUtils?.setGlobalHandler) return;
  installed = true;
  const previous = errorUtils.getGlobalHandler?.();
  errorUtils.setGlobalHandler((error, isFatal) => {
    captureException(error, { fatal: Boolean(isFatal), source: 'global-handler' });
    previous?.(error, isFatal);
  });
}

/** Test helper. */
export function resetMonitoringForTests(): void {
  installed = false;
  reporter = null;
  recent.length = 0;
}
