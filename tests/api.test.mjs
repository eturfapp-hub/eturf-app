// ET-071: the API client: error shape, session expiry on 401, silent token refresh (ET-022, ET-037).
import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import axios, { AxiosError } from 'axios';

globalThis.__DEV__ = true;
delete process.env.EXPO_PUBLIC_API_URL;
const { default: api, ApiError, REQUEST_TIMEOUT_MS } = await import('../src/services/api.ts');
const { useAuthStore } = await import('../src/store/authStore.ts');
const keychain = await import('./stubs/secure-store.mjs');

let calls;
let script; // (config) => { status, body } | 'network' | 'timeout'

function adapter(config) {
  calls.push({ url: config.url, auth: config.headers?.Authorization ?? config.headers?.get?.('Authorization'), body: config.data });
  const r = script(config);
  const reject = (msg, code, response) => Promise.reject(new AxiosError(msg, code, config, null, response));
  if (r === 'network') return reject('Network Error', 'ERR_NETWORK');
  if (r === 'timeout') return reject('timeout of 20000ms exceeded', 'ECONNABORTED');
  const response = { status: r.status, statusText: '', headers: {}, config, data: r.body };
  return r.status >= 200 && r.status < 300 ? Promise.resolve(response) : reject('Request failed', 'ERR_BAD_REQUEST', response);
}
api.defaults.adapter = adapter;
axios.defaults.adapter = adapter;

const ok = (data) => ({ status: 200, body: { statusCode: 200, success: true, message: 'ok', data } });
const fail = (status, message, code, errors) => ({ status, body: { statusCode: status, success: false, message, code, errors } });
const tick = () => new Promise((r) => setTimeout(r, 15));
const signIn = () => useAuthStore.setState({ user: { _id: 'u1', role: 'player' }, token: 'tok-1', refreshToken: 'ref-1', isLoggedIn: true, role: 'player' });

beforeEach(async () => {
  calls = [];
  script = () => ok({});
  keychain.store.clear();
  signIn();
  await tick();
});

test('exposes the request timeout used by the client', () => {
  assert.equal(REQUEST_TIMEOUT_MS, 20000);
  assert.equal(api.defaults.timeout, 20000);
});

test('unwraps the { data } envelope and sends the bearer token', async () => {
  script = () => ok({ venues: [1, 2] });
  const res = await api.get('/venues');
  assert.deepEqual(res.data, { venues: [1, 2] });
  assert.equal(calls[0].auth, 'Bearer tok-1');
});

test('sends no Authorization header when signed out', async () => {
  useAuthStore.getState().logout();
  await api.get('/venues');
  assert.equal(calls[0].auth, undefined);
});

test('a failed call becomes an ApiError that keeps status, code and details', async () => {
  script = () => fail(409, 'Slot already booked', 'SLOT_TAKEN', [{ field: 'slotId' }]);
  await assert.rejects(api.post('/bookings', {}), (e) => {
    assert.ok(e instanceof ApiError);
    assert.equal(e.message, 'Slot already booked');
    assert.equal(e.status, 409);
    assert.equal(e.code, 'SLOT_TAKEN');
    assert.deepEqual(e.details, [{ field: 'slotId' }]);
    assert.equal(e.isNetworkError, false);
    return true;
  });
  assert.equal(useAuthStore.getState().isLoggedIn, true, 'a 409 never signs the user out');
});

test('no connection and timeouts are flagged and worded for the user', async () => {
  script = () => 'network';
  await assert.rejects(api.get('/x'), (e) => e.isNetworkError && /Network error/.test(e.message) && e.status === undefined);
  script = () => 'timeout';
  await assert.rejects(api.get('/x'), (e) => e.isNetworkError && /timed out/.test(e.message));
});

test('a 401 on a signed-in request ends the session and wipes stored credentials', async () => {
  await useAuthStore.persist.rehydrate?.();
  useAuthStore.setState({ token: 'tok-1' });
  await tick();
  assert.ok(keychain.store.size > 0, 'tokens were stored');
  script = () => fail(401, 'Invalid token', 'INVALID_TOKEN');
  await assert.rejects(api.get('/profile'), (e) => e.status === 401);
  await tick();
  const s = useAuthStore.getState();
  assert.equal(s.isLoggedIn, false);
  assert.equal(s.token, null);
  assert.equal(s.refreshToken, null);
  assert.equal(keychain.store.size, 0, 'keychain is empty after forced sign-out');
});

test('a 401 from the login endpoints is a wrong code, not an expired session', async () => {
  for (const url of ['/auth/verify-otp', '/auth/send-otp', '/auth/login', '/auth/register', '/auth/refresh']) {
    script = () => fail(401, 'Invalid code', 'OTP_INVALID');
    await assert.rejects(api.post(url, {}), (e) => e.status === 401);
    assert.equal(useAuthStore.getState().isLoggedIn, true, url);
  }
});

test('a late 401 for an old token does not sign out a newer login', async () => {
  script = (config) => {
    useAuthStore.setState({ token: 'tok-NEW' }); // user signed in again while this request was in flight
    return fail(401, 'Invalid token', 'INVALID_TOKEN');
  };
  await assert.rejects(api.get('/profile'));
  await tick();
  assert.equal(useAuthStore.getState().isLoggedIn, true);
  assert.equal(useAuthStore.getState().token, 'tok-NEW');
});

test('an expired access token is renewed silently and the request is replayed once', async () => {
  let n = 0;
  script = (config) => {
    if (config.url?.includes('/auth/refresh')) return ok({ token: 'tok-2', refreshToken: 'ref-2' });
    return n++ === 0 ? fail(401, 'Expired', 'TOKEN_EXPIRED') : ok({ me: true });
  };
  const res = await api.get('/profile');
  assert.deepEqual(res.data, { me: true });
  const s = useAuthStore.getState();
  assert.equal(s.token, 'tok-2');
  assert.equal(s.refreshToken, 'ref-2', 'the refresh token is rotated');
  assert.equal(s.isLoggedIn, true);
  const profile = calls.filter((c) => c.url === '/profile');
  assert.equal(profile.length, 2);
  assert.equal(profile[1].auth, 'Bearer tok-2', 'the replay carries the new token');
  assert.equal(calls.filter((c) => c.url?.includes('/auth/refresh')).length, 1);
});

test('parallel expired requests share one refresh (a second use would revoke the session)', async () => {
  const seen = new Set();
  script = (config) => {
    if (config.url?.includes('/auth/refresh')) return ok({ token: 'tok-2', refreshToken: 'ref-2' });
    const key = config.url + (config.headers?.Authorization ?? '');
    if (!seen.has(key) && String(config.headers?.Authorization).endsWith('tok-1')) { seen.add(key); return fail(401, 'Expired', 'TOKEN_EXPIRED'); }
    return ok({ url: config.url });
  };
  const results = await Promise.all([api.get('/a'), api.get('/b'), api.get('/c')]);
  assert.deepEqual(results.map((r) => r.data.url), ['/a', '/b', '/c']);
  assert.equal(calls.filter((c) => c.url?.includes('/auth/refresh')).length, 1);
});

test('a rejected refresh token ends the session', async () => {
  script = (config) => (config.url?.includes('/auth/refresh') ? fail(401, 'Revoked', 'INVALID_REFRESH') : fail(401, 'Expired', 'TOKEN_EXPIRED'));
  await assert.rejects(api.get('/profile'), (e) => e.status === 401);
  await tick();
  assert.equal(useAuthStore.getState().isLoggedIn, false);
});

test('a refresh that fails only because we are offline keeps the session', async () => {
  script = (config) => (config.url?.includes('/auth/refresh') ? 'network' : fail(401, 'Expired', 'TOKEN_EXPIRED'));
  await assert.rejects(api.get('/profile'), (e) => e instanceof ApiError && e.isNetworkError);
  await tick();
  const s = useAuthStore.getState();
  assert.equal(s.isLoggedIn, true);
  assert.equal(s.refreshToken, 'ref-1');
});

test('an expired token with no refresh token signs out', async () => {
  useAuthStore.setState({ refreshToken: null });
  script = () => fail(401, 'Expired', 'TOKEN_EXPIRED');
  await assert.rejects(api.get('/profile'));
  await tick();
  assert.equal(useAuthStore.getState().isLoggedIn, false);
});

test('a request is replayed at most once even if it expires again', async () => {
  script = (config) => (config.url?.includes('/auth/refresh') ? ok({ token: 'tok-2', refreshToken: 'ref-2' }) : fail(401, 'Expired', 'TOKEN_EXPIRED'));
  await assert.rejects(api.get('/profile'));
  assert.equal(calls.filter((c) => c.url === '/profile').length, 2);
});
