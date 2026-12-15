import axios, { type AxiosError } from 'axios';
import { useAuthStore } from '../store/authStore';
import { clearStoredSession } from './secureSession';

export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:4000';

/** Requests that take longer than this fail instead of hanging the UI forever. */
export const REQUEST_TIMEOUT_MS = 20_000;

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

// The backend wraps every payload as { statusCode, data, message, success }.
// Unwrap res.data down to that inner `data` so callers can do r.data.user, r.data.venues, etc.
api.interceptors.response.use(
  (res) => {
    res.data = res.data?.data;
    return res;
  },
  (err: AxiosError<{ message?: string; code?: string; errors?: unknown }>) => {
    const status = err.response?.status;
    const body = err.response?.data;

    if (status === 401 && !isCredentialCheck(err.config?.url)) {
      const sent = String(err.config?.headers?.Authorization ?? '').replace(/^Bearer /, '') || null;
      handleExpiredSession(sent);
    }

    const message = !err.response
      ? err.code === 'ECONNABORTED'
        ? 'The request timed out. Check your connection and try again.'
        : 'Network error. Check your connection and try again.'
      : body?.message ?? err.message ?? 'Something went wrong';

    return Promise.reject(
      new ApiError(message, { status, code: body?.code, details: body?.errors, isNetworkError: !err.response })
    );
  }
);

export default api;
