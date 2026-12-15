import { launchLocationLabel, resolveLaunchCity } from './utils/launchCity';

/**
 * MOCK_MODE — flip EXPO_PUBLIC_MOCK_MODE in .env (then restart Metro).
 *
 *   true  → app runs fully offline on static data from mockData.ts,
 *           auto-logged-in as a mock user. No backend, Firebase, or
 *           Socket.io needed. Use for UI work.
 *   false → real API + Firebase Auth + Socket.io.
 */
export const MOCK_MODE = process.env.EXPO_PUBLIC_MOCK_MODE === 'true';

/**
 * AUTH_USE_EMAIL — quick toggle for the login screen's input field.
 *   true  → collects an email address instead of a phone number.
 *   false → original BD phone number + OTP flow.
 * Flip this back to false to restore phone number login.
 */
export const AUTH_USE_EMAIL = true;

/**
 * Launch market (D-01): a Sylhet pilot by default. Set EXPO_PUBLIC_LAUNCH_CITY to another city, or to an empty
 * string for no restriction. Keep the literal `process.env.EXPO_PUBLIC_LAUNCH_CITY`: Expo inlines it at build time.
 */
export const LAUNCH_CITY: string | undefined = resolveLaunchCity(process.env.EXPO_PUBLIC_LAUNCH_CITY);
export const LAUNCH_LOCATION_LABEL = launchLocationLabel(LAUNCH_CITY);
