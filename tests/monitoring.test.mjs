// ET-028 (app side): crash reporting hook: scrubbing, bounded memory, never throws, global handler chaining, 5xx capture.
import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import axios, { AxiosError } from 'axios';

globalThis.__DEV__ = true;
delete process.env.EXPO_PUBLIC_API_URL;
const mon = await import('../src/utils/monitoring.ts');
const { default: api, routePattern } = await import('../src/services/api.ts');
const { useAuthStore } = await import('../src/store/authStore.ts');
const keychain = await import('./stubs/secure-store.mjs');

beforeEach(() => mon.resetMonitoringForTests());

test('captures name, message and stack and keeps them in the recent ring', () => {
  mon.captureException(new TypeError('boom'), { screen: 'Home', retries: 2, fatal: false });
  const [r] = mon.recentReports();
  assert.equal(r.name, 'TypeError');
  assert.equal(r.message, 'boom');
  assert.ok(r.stack.includes('TypeError'));
  assert.deepEqual(r.context, { screen: 'Home', retries: 2, fatal: false });
});

test('redacts credential and personal-data keys and drops objects', () => {
  mon.captureException(new Error('x'), {
    token: 'abc', refreshToken: 'def', Authorization: 'Bearer zzz', phone: '01712345678', email: 'a@b.co',
    otp: '123456', userName: 'Arif', nested: { a: 1 }, fn: () => 1, ok: 'fine',
  });
  const c = mon.recentReports()[0].context;
  for (const k of ['token', 'refreshToken', 'Authorization', 'phone', 'email', 'otp', 'userName']) assert.equal(c[k], '[redacted]', k);
  assert.equal(c.ok, 'fine');
  assert.ok(!('nested' in c) && !('fn' in c));
});

test('masks bearer tokens, jwts, emails and long numbers inside message and stack text', () => {
  const jwt = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.abcdefghijk';
  const e = new Error(`failed for arif@example.com on 01712345678 with Bearer ${jwt} and ${jwt}`);
  mon.captureException(e);
  const r = mon.recentReports()[0];
  for (const text of [r.message, r.stack]) {
    assert.ok(!text.includes('arif@example.com'), 'email');
    assert.ok(!text.includes('01712345678'), 'number');
    assert.ok(!text.includes(jwt), 'jwt');
  }
});

test('truncates long messages and keeps only the newest 20 reports', () => {
  mon.captureException(new Error('m'.repeat(5000)));
  assert.equal(mon.recentReports()[0].message.length, 300);
  mon.clearRecentReports();
  for (let i = 0; i < 30; i++) mon.captureException(new Error(`e${i}`));
  const reports = mon.recentReports();
  assert.equal(reports.length, 20);
  assert.equal(reports[0].message, 'e10');
  assert.equal(reports[19].message, 'e29');
});

test('passes the scrubbed report to a registered reporter and survives a throwing reporter', () => {
  const seen = [];
  mon.setErrorReporter((r) => seen.push(r));
  mon.captureException(new Error('one'), { token: 'secret' });
  assert.equal(seen.length, 1);
  assert.equal(seen[0].context.token, '[redacted]');
  mon.setErrorReporter(() => { throw new Error('reporter down'); });
  assert.doesNotThrow(() => mon.captureException(new Error('two')));
  assert.doesNotThrow(() => mon.captureException(undefined));
  assert.doesNotThrow(() => mon.captureException({ message: 42 }));
});

test('global handler records the error then runs the previous handler, and installs only once', () => {
  let current = (error, fatal) => calledPrev.push([error, fatal]);
  const calledPrev = [];
  const utils = { getGlobalHandler: () => current, setGlobalHandler: (h) => { current = h; } };
  mon.installGlobalHandlers(utils);
  const first = current;
  mon.installGlobalHandlers(utils);
  assert.equal(current, first, 'second install must not wrap again');
  const err = new Error('crash');
  current(err, true);
  assert.equal(calledPrev.length, 1);
  assert.equal(calledPrev[0][0], err);
  assert.equal(calledPrev[0][1], true);
  const r = mon.recentReports()[0];
  assert.equal(r.message, 'crash');
  assert.equal(r.context.fatal, true);
  assert.equal(r.context.source, 'global-handler');
});

test('install does nothing without an ErrorUtils object', () => {
  assert.doesNotThrow(() => mon.installGlobalHandlers(undefined));
  assert.doesNotThrow(() => mon.installGlobalHandlers({}));
});

test('routePattern strips the query string and masks object ids', () => {
  assert.equal(routePattern('/venues/64f0a1b2c3d4e5f6a7b8c9d0/slots?date=2026-12-15&phone=01712345678'), '/venues/:id/slots');
  assert.equal(routePattern(undefined), '');
  assert.equal(routePattern('/bookings'), '/bookings');
});

// -- 5xx capture in the API client ------------------------------------------------------
let script;
function adapter(config) {
  const r = script(config);
  const reject = (msg, code, response) => Promise.reject(new AxiosError(msg, code, config, null, response));
  if (r === 'network') return reject('Network Error', 'ERR_NETWORK');
  const response = { status: r.status, statusText: '', headers: {}, config, data: r.body };
  return r.status < 300 ? Promise.resolve(response) : reject('Request failed', 'ERR_BAD_RESPONSE', response);
}
api.defaults.adapter = adapter;
axios.defaults.adapter = adapter;

test('a 500 is reported with method and masked route; 4xx and offline failures are not', async () => {
  useAuthStore.setState({ user: { _id: 'u1', role: 'player' }, token: 't', refreshToken: 'r', isLoggedIn: true });
  keychain.store.clear();

  script = () => ({ status: 500, body: { statusCode: 500, success: false, message: 'Internal server error' } });
  await assert.rejects(api.get('/venues/64f0a1b2c3d4e5f6a7b8c9d0/slots?date=2031-03-09'));
  let reports = mon.recentReports();
  assert.equal(reports.length, 1);
  assert.deepEqual(reports[0].context, { status: 500, method: 'GET', route: '/venues/:id/slots' });
  assert.ok(!JSON.stringify(reports[0]).includes('64f0a1b2c3d4e5f6a7b8c9d0'));
  assert.ok(!JSON.stringify(reports[0]).includes('2031-03-09'));

  mon.clearRecentReports();
  script = () => ({ status: 409, body: { statusCode: 409, success: false, message: 'Slot taken', code: 'SLOT_NOT_AVAILABLE' } });
  await assert.rejects(api.post('/bookings', {}));
  script = () => 'network';
  await assert.rejects(api.get('/venues'));
  assert.equal(mon.recentReports().length, 0);
});
