// Friends screen helpers: the code people type, and the "last active" text.
import test from 'node:test';
import assert from 'node:assert/strict';
import { isReferralCode, lastActiveLabel, normaliseReferralCode } from '../src/utils/friends.ts';

test('a pasted or typed code is tidied into PITCH-XXXX-XX', () => {
  assert.equal(normaliseReferralCode('PITCH-AB3D-7K'), 'PITCH-AB3D-7K');
  assert.equal(normaliseReferralCode('  pitch-ab3d-7k '), 'PITCH-AB3D-7K');
  assert.equal(normaliseReferralCode('pitchab3d7k'), 'PITCH-AB3D-7K', 'dashes put back');
  assert.equal(normaliseReferralCode('PITCH AB3D 7K'), 'PITCH-AB3D-7K', 'spaces instead of dashes');
});

test('only a real code shape passes: no 0, 1, I or O, exact lengths', () => {
  assert.ok(isReferralCode('PITCH-AB3D-7K'));
  for (const bad of ['', 'hello', 'PITCH-AB3D-7', 'PITCH-AB3D-7KK', 'PITCH-AB0D-7K', 'PITCH-AB1D-7K', 'PITCH-ABID-7K', 'PITCH-ABOD-7K', 'pitch-ab3d-7k', 'PITCH-AB3D-7K\n', 'XPITCH-AB3D-7K']) {
    assert.equal(isReferralCode(bad), false, JSON.stringify(bad));
  }
});

test('junk stays junk (it is not "fixed" into a valid code)', () => {
  assert.equal(isReferralCode(normaliseReferralCode('hello')), false);
  assert.equal(isReferralCode(normaliseReferralCode('PITCH-AB3D')), false);
});

test('last active text', () => {
  const now = Date.parse('2026-12-16T12:00:00Z');
  const ago = (ms) => new Date(now - ms).toISOString();
  assert.equal(lastActiveLabel(undefined, now), '');
  assert.equal(lastActiveLabel('not a date', now), '');
  assert.equal(lastActiveLabel(ago(2 * 60000), now), 'Active now');
  assert.equal(lastActiveLabel(ago(25 * 60000), now), 'Active 25m ago');
  assert.equal(lastActiveLabel(ago(3 * 3600000), now), 'Active 3h ago');
  assert.equal(lastActiveLabel(ago(4 * 86400000), now), 'Last active 4d ago');
  assert.equal(lastActiveLabel(new Date(now + 5 * 60000).toISOString(), now), 'Active now', 'a clock slightly ahead is not negative');
});
