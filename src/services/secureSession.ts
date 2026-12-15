import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { StateStorage } from 'zustand/middleware';

/**
 * The JWT must never sit in plain AsyncStorage. This wraps AsyncStorage for the zustand
 * `persist` middleware: everything except `state.token` goes to AsyncStorage as before,
 * the token goes to the OS keychain/keystore via expo-secure-store.
 */
const TOKEN_KEY = 'eturf_auth_token';
/** Long-lived rotating refresh token (ET-037). Same keychain rules as the access token. */
const REFRESH_KEY = 'eturf_auth_refresh';
/** Legacy plaintext copy of the whole session (token included) written for biometric quick-login. */
const LEGACY_BIOMETRIC_SESSION_KEY = '@eturf_biometric_session';

const TOKEN_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

async function readSecret(key: string): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(key, TOKEN_OPTIONS);
  } catch {
    return null;
  }
}

async function writeSecret(key: string, value: string | null | undefined): Promise<void> {
  try {
    if (value) await SecureStore.setItemAsync(key, value, TOKEN_OPTIONS);
    else await SecureStore.deleteItemAsync(key, TOKEN_OPTIONS);
  } catch {
    // Never fall back to plaintext storage: if the keychain is unavailable the user simply signs in again.
  }
}

/** Removes plaintext session copies left by older app versions. */
export async function purgeLegacyPlaintextSession(): Promise<void> {
  await AsyncStorage.removeItem(LEGACY_BIOMETRIC_SESSION_KEY).catch(() => {});
}

/** Wipes every stored credential. Call on logout and on forced sign-out. */
export async function clearStoredSession(): Promise<void> {
  await writeSecret(TOKEN_KEY, null);
  await writeSecret(REFRESH_KEY, null);
  await purgeLegacyPlaintextSession();
}

export const secureAuthStorage: StateStorage = {
  async getItem(name) {
    void purgeLegacyPlaintextSession();
    const raw = await AsyncStorage.getItem(name);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      const state = parsed?.state;
      if (!state) return raw;

      let token = await readSecret(TOKEN_KEY);
      const refreshToken = await readSecret(REFRESH_KEY);
      if (!token && typeof state.token === 'string' && state.token) {
        // Migrate a token persisted in plaintext by an older version, then strip it from AsyncStorage.
        token = state.token;
        await writeSecret(TOKEN_KEY, token);
        const rest = { ...state };
        delete rest.token;
        await AsyncStorage.setItem(name, JSON.stringify({ ...parsed, state: rest })).catch(() => {});
      }
      return JSON.stringify({ ...parsed, state: { ...state, token: token ?? null, refreshToken: refreshToken ?? null } });
    } catch {
      return raw;
    }
  },

  async setItem(name, value) {
    try {
      const parsed = JSON.parse(value);
      const { token, refreshToken, ...rest } = parsed?.state ?? {};
      await writeSecret(TOKEN_KEY, token);
      await writeSecret(REFRESH_KEY, refreshToken);
      await AsyncStorage.setItem(name, JSON.stringify({ ...parsed, state: rest }));
    } catch {
      // Unparseable value: do not persist it (it could contain the token).
    }
  },

  async removeItem(name) {
    await writeSecret(TOKEN_KEY, null);
    await writeSecret(REFRESH_KEY, null);
    await AsyncStorage.removeItem(name);
  },
};
