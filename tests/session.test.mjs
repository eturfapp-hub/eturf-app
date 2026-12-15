// ET-071: the login token must live in the keychain, never in plain storage (ET-021).
import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { secureAuthStorage, clearStoredSession, purgeLegacyPlaintextSession } from '../src/services/secureSession.ts';
import * as keychain from './stubs/secure-store.mjs';
import AsyncStorage, { store as plain } from './stubs/async-storage.mjs';

const NAME = 'auth-store';
const persisted = (state) => JSON.stringify({ state, version: 0 });

beforeEach(() => { keychain.store.clear(); plain.clear(); keychain.failures.next = false; });

test('saving keeps both tokens out of plain storage and in the keychain', async () => {
  await secureAuthStorage.setItem(NAME, persisted({ token: 'access-1', refreshToken: 'refresh-1', role: 'player', isLoggedIn: true }));
  const raw = plain.get(NAME);
  assert.ok(raw, 'the rest of the state is saved');
  assert.doesNotMatch(raw, /access-1|refresh-1/);
  assert.equal(JSON.parse(raw).state.role, 'player');
  assert.deepEqual([...keychain.store.values()].sort(), ['access-1', 'refresh-1']);
});

test('loading puts the tokens back from the keychain', async () => {
  await secureAuthStorage.setItem(NAME, persisted({ token: 'access-1', refreshToken: 'refresh-1', role: 'owner' }));
  const state = JSON.parse(await secureAuthStorage.getItem(NAME)).state;
  assert.equal(state.token, 'access-1');
  assert.equal(state.refreshToken, 'refresh-1');
  assert.equal(state.role, 'owner');
});

test('loading with nothing stored returns null', async () => {
  assert.equal(await secureAuthStorage.getItem(NAME), null);
});

test('a plaintext token from an older app version is moved to the keychain and stripped', async () => {
  plain.set(NAME, persisted({ token: 'old-plain-token', role: 'player' }));
  const state = JSON.parse(await secureAuthStorage.getItem(NAME)).state;
  assert.equal(state.token, 'old-plain-token');
  assert.ok([...keychain.store.values()].includes('old-plain-token'));
  assert.doesNotMatch(plain.get(NAME), /old-plain-token/);
});

test('the legacy biometric plaintext session is deleted on load and on request', async () => {
  plain.set('@eturf_biometric_session', JSON.stringify({ token: 'leaked' }));
  plain.set(NAME, persisted({ role: 'player' }));
  await secureAuthStorage.getItem(NAME);
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(plain.has('@eturf_biometric_session'), false);
  plain.set('@eturf_biometric_session', 'x');
  await purgeLegacyPlaintextSession();
  assert.equal(plain.has('@eturf_biometric_session'), false);
});

test('logging out wipes the keychain and the stored state', async () => {
  await secureAuthStorage.setItem(NAME, persisted({ token: 'a', refreshToken: 'b' }));
  await secureAuthStorage.removeItem(NAME);
  assert.equal(keychain.store.size, 0);
  assert.equal(plain.has(NAME), false);
});

test('clearStoredSession wipes both tokens and the legacy copy', async () => {
  await secureAuthStorage.setItem(NAME, persisted({ token: 'a', refreshToken: 'b' }));
  plain.set('@eturf_biometric_session', 'x');
  await clearStoredSession();
  assert.equal(keychain.store.size, 0);
  assert.equal(plain.has('@eturf_biometric_session'), false);
});

test('an unavailable keychain never falls back to plain storage', async () => {
  keychain.failures.next = true;
  await secureAuthStorage.setItem(NAME, persisted({ token: 'secret-token', refreshToken: 'secret-refresh', role: 'player' }));
  assert.doesNotMatch(plain.get(NAME) ?? '', /secret-token|secret-refresh/);
});

test('an unparseable value is not persisted at all', async () => {
  await secureAuthStorage.setItem(NAME, '{not json "token":"abc"');
  assert.equal(plain.size, 0);
  assert.equal(keychain.store.size, 0);
  assert.ok(AsyncStorage);
});
