// In-memory stand-in for @react-native-async-storage/async-storage (plain, unencrypted storage). Test-only.
export const store = new Map();
const AsyncStorage = {
  async getItem(k) { return store.has(k) ? store.get(k) : null; },
  async setItem(k, v) { store.set(k, v); },
  async removeItem(k) { store.delete(k); },
};
export default AsyncStorage;
