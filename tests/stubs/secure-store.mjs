// In-memory stand-in for expo-secure-store (the OS keychain). Test-only.
export const store = new Map();
export const WHEN_UNLOCKED_THIS_DEVICE_ONLY = 'WHEN_UNLOCKED_THIS_DEVICE_ONLY';
export const failures = { next: false };
export async function getItemAsync(key) { if (failures.next) throw new Error('keychain unavailable'); return store.has(key) ? store.get(key) : null; }
export async function setItemAsync(key, value) { if (failures.next) throw new Error('keychain unavailable'); store.set(key, value); }
export async function deleteItemAsync(key) { if (failures.next) throw new Error('keychain unavailable'); store.delete(key); }
