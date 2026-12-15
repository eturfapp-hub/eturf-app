import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkEmail, checkBDPhone, checkMfsNumber, checkPersonName, checkBankAccountNumber,
  checkRoutingNumber, checkNid, checkOtp, isObjectId, isSafeVenueLinkPath,
} from '../src/utils/inputValidation.ts';

const ok = (r, value) => { assert.equal(r.ok, true, JSON.stringify(r)); if (value !== undefined) assert.equal(r.value, value); };
const bad = (r) => { assert.equal(r.ok, false, JSON.stringify(r)); assert.ok(r.error.length > 0); };

test('email: normalises and rejects malformed addresses', () => {
  ok(checkEmail('  Owner@Example.COM '), 'owner@example.com');
  for (const v of ['', 'plain', 'a@b', 'a@@b.com', 'a b@c.com', 'a@b..com', '@b.com', 'a@.com', 'a@b.', `${'x'.repeat(250)}@b.com`]) bad(checkEmail(v));
});

test('BD phone: accepts the common spellings, rejects the rest', () => {
  for (const v of ['01712345678', '1712345678', '+8801712345678', '880 1712-345678']) ok(checkBDPhone(v), '1712345678');
  for (const v of ['', '0171234567', '02712345678', '01212345678', 'abcdefghijk', '017123456789012']) bad(checkBDPhone(v));
  assert.equal(checkMfsNumber, checkBDPhone);
});

test('person name: letters only, length bounded, whitespace collapsed', () => {
  ok(checkPersonName('  Tanvir   Ahmed '), 'Tanvir Ahmed');
  ok(checkPersonName("Mary-Jane O'Neil Jr."));
  ok(checkPersonName('তানভীর আহমেদ'));
  for (const v of ['', 'A', '1234', 'Bob<script>', 'Name; DROP TABLE', 'x'.repeat(81)]) bad(checkPersonName(v));
});

test('bank account: digits only, separators stripped, 6-20 long', () => {
  ok(checkBankAccountNumber('1071 2000-34928'), '1071200034928');
  for (const v of ['', '12345', '1'.repeat(21), '1234ABCD5678', '12.5e3456', '１２３４５６７']) bad(checkBankAccountNumber(v));
});

test('routing number: optional, exactly 9 digits when given', () => {
  ok(checkRoutingNumber(''), undefined);
  ok(checkRoutingNumber('125 271 829'), '125271829');
  for (const v of ['12527182', '1252718290', 'abcdefghi']) bad(checkRoutingNumber(v));
});

test('NID: 10, 13 or 17 digits', () => {
  for (const v of ['1234567890', '1234567890123', '1992269584739201'.slice(0, 16) + '1']) ok(checkNid(v));
  ok(checkNid('8273 4567 89'), '8273456789');
  for (const v of ['', '123456789', '12345678901', '1234567890123456', 'ABCDEFGHIJ', '1234-5678-9X']) bad(checkNid(v));
});

test('OTP: exactly 6 digits', () => {
  ok(checkOtp('123 456'), '123456');
  for (const v of ['', '12345', '1234567', 'abcdef']) bad(checkOtp(v));
});

test('ObjectId and deep-link guard: only v/<24 hex> passes', () => {
  const id = '65a1b2c3d4e5f60718293a4b';
  assert.equal(isObjectId(id), true);
  for (const v of ['', 'abc', id + '0', id.slice(1), 'zzzzzzzzzzzzzzzzzzzzzzzz', null, undefined, 12, {}]) assert.equal(isObjectId(v), false);

  for (const p of [`v/${id}`, `/v/${id}`, `v/${id}/`, `/v/${id}?ref=x`, `v/${id.toUpperCase()}`]) assert.equal(isSafeVenueLinkPath(p), true, p);
  for (const p of ['v/', 'v/abc', `v/${id}/extra`, 'v/..%2f..%2fadmin', 'v/../admin', `v/${id}%2f..`, `x/${id}`, 'v/%2e%2e', `//v/${id}`]) assert.equal(isSafeVenueLinkPath(p), false, p);
});
