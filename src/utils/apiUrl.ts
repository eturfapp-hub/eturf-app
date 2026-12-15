/**
 * Decides which backend the app talks to (ET-055).
 *
 * - Development (`__DEV__`): EXPO_PUBLIC_API_URL if set, otherwise http://localhost:4000 so a local backend just works.
 * - Release builds: EXPO_PUBLIC_API_URL is REQUIRED and must be a public https:// address. There is no
 *   localhost fallback and no plain http, so a release build that was made without the setting fails loudly at
 *   start-up instead of shipping an app that silently cannot reach the server (or talks to it unencrypted).
 *
 * The value is the server ROOT. A trailing slash or a trailing "/api/v1" is removed, because the client adds
 * "/api/v1" itself (and the socket connects to the root).
 */
export const DEV_API_URL = 'http://localhost:4000';

const PRIVATE_HOST =
  /^(localhost|\[?::1\]?$|127\.|10\.|0\.0\.0\.0|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|.*\.local$|.*\.internal$)/i;

export function resolveApiUrl(raw: string | undefined, isDev: boolean): string {
  const value = (raw ?? '').trim();

  if (!value) {
    if (isDev) return DEV_API_URL;
    throw new Error(
      'EXPO_PUBLIC_API_URL is not set. A release build needs the public https:// address of the Eturf API ' +
        '(set it in the EAS environment for this build profile).'
    );
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`EXPO_PUBLIC_API_URL is not a valid URL: "${value}"`);
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new Error(`EXPO_PUBLIC_API_URL must start with https:// (got "${url.protocol}")`);
  }

  if (!isDev) {
    if (url.protocol !== 'https:') {
      throw new Error('EXPO_PUBLIC_API_URL must use https:// in a release build (plain http is not allowed).');
    }
    if (PRIVATE_HOST.test(url.hostname)) {
      throw new Error(
        `EXPO_PUBLIC_API_URL points at a local or private address ("${url.hostname}"); a release build needs the public API host.`
      );
    }
  }

  const path = url.pathname.replace(/\/+$/, '').replace(/\/api\/v1$/i, '');
  return `${url.protocol}//${url.host}${path}`;
}
