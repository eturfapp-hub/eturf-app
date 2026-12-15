// ET-071: pure helpers (API address rules, money, staff permissions, phone numbers, error text).
import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveApiUrl, DEV_API_URL } from '../src/utils/apiUrl.ts';
import { formatTaka } from '../src/utils/money.ts';
import { staffCan } from '../src/utils/staffAccess.ts';
import { errorMessage } from '../src/utils/errors.ts';
import { normalizeBDPhone, isValidBDPhone, getBDPhoneError } from '../src/utils/phoneValidation.ts';

test('API url: development falls back to localhost, release must be configured', () => {
  assert.equal(resolveApiUrl(undefined, true), DEV_API_URL);
  assert.equal(resolveApiUrl('  ', true), DEV_API_URL);
  assert.throws(() => resolveApiUrl(undefined, false), /EXPO_PUBLIC_API_URL is not set/);
  assert.throws(() => resolveApiUrl('', false), /not set/);
});

test('API url: release builds refuse plain http, local and private hosts', () => {
  assert.throws(() => resolveApiUrl('http://api.eturf.app', false), /https/);
  for (const host of ['localhost', '127.0.0.1', '10.0.0.5', '192.168.1.9', '172.16.0.1', '172.31.255.1', 'box.local', 'db.internal', '0.0.0.0', '169.254.1.1']) {
    assert.throws(() => resolveApiUrl(`https://${host}`, false), /local or private/, host);
  }
  assert.equal(resolveApiUrl('https://172.32.0.1', false), 'https://172.32.0.1', '172.32 is public space');
});

test('API url: development may use http and private hosts', () => {
  assert.equal(resolveApiUrl('http://192.168.1.9:4000', true), 'http://192.168.1.9:4000');
});

test('API url: trailing slash and /api/v1 are removed, other paths kept', () => {
  assert.equal(resolveApiUrl('https://api.eturf.app/', false), 'https://api.eturf.app');
  assert.equal(resolveApiUrl('https://api.eturf.app/api/v1', false), 'https://api.eturf.app');
  assert.equal(resolveApiUrl('https://api.eturf.app/api/v1/', false), 'https://api.eturf.app');
  assert.equal(resolveApiUrl('https://eturf.app/backend', false), 'https://eturf.app/backend');
});

test('API url: garbage and non-http schemes are rejected even in development', () => {
  assert.throws(() => resolveApiUrl('not a url', true), /not a valid URL/);
  assert.throws(() => resolveApiUrl('ftp://x.example', true), /https:\/\//);
});

test('money: whole taka, a missing amount is a dash and never 0', () => {
  assert.equal(formatTaka(1500), '৳1,500');
  assert.equal(formatTaka(0), '৳0');
  assert.equal(formatTaka(null), '—');
  assert.equal(formatTaka(undefined), '—');
  assert.equal(formatTaka(NaN), '—');
});

test('staff permissions: fail closed, scoped by venue', () => {
  const a = [
    { venueId: 'v1', venueName: 'One', permissions: ['manage_profile'] },
    { venueId: 'v2', venueName: 'Two', permissions: ['view_financials'] },
  ];
  assert.equal(staffCan([], 'manage_profile'), false, 'nothing loaded yet');
  assert.equal(staffCan(a, 'manage_profile', 'v1'), true);
  assert.equal(staffCan(a, 'manage_profile', 'v2'), false, 'permission belongs to another venue');
  assert.equal(staffCan(a, 'view_financials', 'v1'), false);
  assert.equal(staffCan(a, 'view_financials'), true, 'no venue given: any assignment counts');
  assert.equal(staffCan(a, 'manage_pitches'), false);
});

test('errorMessage: uses a real message, otherwise the fallback', () => {
  assert.equal(errorMessage(new Error('Slot already booked')), 'Slot already booked');
  assert.equal(errorMessage({ message: '  ' }, 'fb'), 'fb');
  assert.equal(errorMessage(null, 'fb'), 'fb');
  assert.equal(errorMessage('boom'), 'Something went wrong. Please try again.');
  assert.equal(errorMessage({ message: 42 }, 'fb'), 'fb');
});

test('BD phone: normalise, validate and explain', () => {
  assert.equal(normalizeBDPhone('+880 1712-345678'), '1712345678');
  assert.equal(normalizeBDPhone('01712345678'), '1712345678');
  assert.equal(normalizeBDPhone('8801712345678'), '1712345678');
  assert.equal(isValidBDPhone('1712345678'), true);
  assert.equal(isValidBDPhone('1212345678'), false);
  assert.equal(isValidBDPhone('171234567'), false);
  assert.equal(getBDPhoneError(''), null);
  assert.match(getBDPhoneError('7'), /start with 1/);
  assert.match(getBDPhoneError('12'), /operator code/);
  assert.equal(getBDPhoneError('17123'), null, 'still plausible while typing');
  assert.equal(getBDPhoneError('1712345678'), null);
});
