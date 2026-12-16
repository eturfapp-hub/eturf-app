import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '../store/authStore';
import { clearStoredSession } from './secureSession';
import { resolveApiUrl } from '../utils/apiUrl';
import { captureException } from '../utils/monitoring';

// Release builds require a public https URL from the build environment; localhost is a development-only default (ET-055).
// Keep the literal `process.env.EXPO_PUBLIC_API_URL`: Expo inlines it at build time only in that exact form.
export const API_BASE_URL = resolveApiUrl(process.env.EXPO_PUBLIC_API_URL, __DEV__);

/** `/venues/64f0...c1/slots?date=...` -> `/venues/:id/slots` (no query string, ids masked). */
export function routePattern(url: string | undefined): string {
  return (url ?? '').split('?')[0].replace(/[0-9a-f]{24}/gi, ':id');
}

/** Requests that take longer than this fail instead of hanging the UI forever. */
export const REQUEST_TIMEOUT_MS = 20_000;
/** Photo uploads send megabytes over a mobile connection, so they get longer than an ordinary request. */
export const UPLOAD_TIMEOUT_MS = 60_000;

/**
 * Error thrown for every failed API call. Unlike a bare `Error(message)` it keeps the HTTP
 * status, the backend error code and any validation details, so screens and global handlers
 * can tell a 401 from a 409 from a network failure.
 */
export class ApiError extends Error {
  readonly status: number | undefined;
  readonly code: string | undefined;
  readonly details: unknown;
  /** True when there was no HTTP response at all (offline, DNS, timeout). */
  readonly isNetworkError: boolean;

  constructor(message: string, opts: { status?: number; code?: string; details?: unknown; isNetworkError?: boolean } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = opts.status;
    this.code = opts.code;
    this.details = opts.details;
    this.isNetworkError = opts.isNetworkError ?? false;
  }
}

const api = axios.create({ baseURL: `${API_BASE_URL}/api/v1`, timeout: REQUEST_TIMEOUT_MS });

// Attach the stored backend JWT to every request
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/** Auth endpoints answer 401 for bad credentials/codes; that is not an expired session. */
const isCredentialCheck = (url?: string) => /\/auth\/(verify-otp|send-otp|login|register|refresh)/.test(url ?? '');

let handlingExpiredSession = false;

/**
 * A 401 on an authenticated request means the token is expired, revoked or invalid:
 * wipe the stored session once so the navigator drops the user back to the login screen.
 */
function handleExpiredSession(sentToken: string | null) {
  const state = useAuthStore.getState();
  // Ignore stale responses from before a newer sign-in, and avoid running twice for parallel 401s.
  if (!state.isLoggedIn || handlingExpiredSession || state.token !== sentToken) return;
  handlingExpiredSession = true;
  state.logout();
  void clearStoredSession().finally(() => {
    handlingExpiredSession = false;
  });
}

/**
 * Exchanges the stored refresh token for a new access token (+ a NEW refresh token; the old one dies).
 * Resolves to the new access token, or null when the session is definitively over (refresh token
 * rejected). Throws on transient failures (offline, timeout, 5xx) so the session is kept.
 * Uses bare axios so it bypasses the interceptors below.
 */
async function refreshAccessToken(): Promise<string | null> {
  const { refreshToken } = useAuthStore.getState();
  if (!refreshToken) return null;
  try {
    const res = await axios.post(
      `${API_BASE_URL}/api/v1/auth/refresh`,
      { refreshToken },
      { timeout: REQUEST_TIMEOUT_MS }
    );
    const data = res.data?.data;
    if (!data?.token || !data?.refreshToken) return null;
    useAuthStore.getState().setToken(data.token, data.refreshToken);
    return data.token as string;
  } catch (e) {
    const status = (e as AxiosError).response?.status;
    if (status === 401 || status === 403) return null;
    throw e;
  }
}

/** One refresh at a time: parallel 401s share it (a second use of a rotated token would revoke the session). */
let refreshInFlight: Promise<string | null> | null = null;

type RetryableConfig = InternalAxiosRequestConfig & { _retried?: boolean };

// The backend wraps every payload as { statusCode, data, message, success }.
// Unwrap res.data down to that inner `data` so callers can do r.data.user, r.data.venues, etc.
api.interceptors.response.use(
  (res) => {
    res.data = res.data?.data;
    return res;
  },
  async (err: AxiosError<{ message?: string; code?: string; errors?: unknown }>) => {
    const status = err.response?.status;
    const body = err.response?.data;
    const config = err.config as RetryableConfig | undefined;

    if (status === 401 && config && !isCredentialCheck(config.url)) {
      const sent = String(config.headers?.Authorization ?? '').replace(/^Bearer /, '') || null;
      const state = useAuthStore.getState();
      if (body?.code === 'TOKEN_EXPIRED' && !config._retried && state.isLoggedIn && state.refreshToken) {
        // Access tokens last 1h: renew silently and replay the request once.
        try {
          const fresh =
            state.token && state.token !== sent
              ? state.token // another request already refreshed while this one was in flight
              : await (refreshInFlight ??= refreshAccessToken().finally(() => {
                  refreshInFlight = null;
                }));
          if (fresh) {
            config._retried = true;
            return api.request(config);
          }
          handleExpiredSession(sent); // refresh token rejected: the session is over
        } catch {
          return Promise.reject(
            new ApiError('Network error. Check your connection and try again.', { isNetworkError: true })
          );
        }
      } else {
        handleExpiredSession(sent); // revoked / invalid / no refresh token
      }
    }

    const message = !err.response
      ? err.code === 'ECONNABORTED'
        ? 'The request timed out. Check your connection and try again.'
        : 'Network error. Check your connection and try again.'
      : body?.message ?? err.message ?? 'Something went wrong';

    const apiError = new ApiError(message, { status, code: body?.code, details: body?.errors, isNetworkError: !err.response });
    // Server faults (5xx) are worth knowing about; 4xx and offline errors are expected and stay out of the reports.
    // The path has ids masked and no query string, so a report never carries a user's identifiers.
    if (status !== undefined && status >= 500) {
      captureException(apiError, { status, method: String(config?.method ?? '').toUpperCase(), route: routePattern(config?.url) });
    }
    return Promise.reject(apiError);
  }
);

export default api;
