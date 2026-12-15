import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { StateStorage } from 'zustand/middleware';

/**
 * The JWT must never sit in plain AsyncStorage. This wraps AsyncStorage for the zustand
 * `persist` middleware: everything except `state.token` goes to AsyncStorage as before,
 * the token goes to the OS keychain/keystore via expo-secure-store.
 */
const TOKEN_KEY = 'eturf_auth_token';
/** Legacy plaintext copy of the whole session (token included) written for biometric quick-login. */
const LEGACY_BIOMETRIC_SESSION_KEY = '@eturf_biometric_session';

const TOKEN_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

async function readToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(TOKEN_KEY, TOKEN_OPTIONS);
  } catch {
    return null;
  }
}

async function writeToken(token: string | null | undefined): Promise<void> {
  try {
    if (token) await SecureStore.setItemAsync(TOKEN_KEY, token, TOKEN_OPTIONS);
    else await SecureStore.deleteItemAsync(TOKEN_KEY, TOKEN_OPTIONS);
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
  await writeToken(null);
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

      let token = await readToken();
      if (!token && typeof state.token === 'string' && state.token) {
        // Migrate a token persisted in plaintext by an older version, then strip it from AsyncStorage.
        token = state.token;
        await writeToken(token);
        const rest = { ...state };
        delete rest.token;
        await AsyncStorage.setItem(name, JSON.stringify({ ...parsed, state: rest })).catch(() => {});
      }
      return JSON.stringify({ ...parsed, state: { ...state, token: token ?? null } });
    } catch {
      return raw;
    }
  },

  async setItem(name, value) {
    try {
      const parsed = JSON.parse(value);
      const { token, ...rest } = parsed?.state ?? {};
      await writeToken(token);
      await AsyncStorage.setItem(name, JSON.stringify({ ...parsed, state: rest }));
    } catch {
      // Unparseable value: do not persist it (it could contain the token).
    }
  },

  async removeItem(name) {
    await writeToken(null);
    await AsyncStorage.removeItem(name);
  },
};
