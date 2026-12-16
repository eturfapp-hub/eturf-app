// D-22: the pure rules behind the payment screens (bKash / Nagad transaction ID, deposit vs cash at the ground, booking phase).
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isValidTrxId, normalizeTrxId, onlineAmount, cashAtVenue, estimateSplit, paymentPhase, bookingBadge, cashNote, holdUntil,
} from '../src/utils/payment.ts';

test('a transaction ID is 6 to 20 letters and digits, trimmed and upper-cased before it is sent', () => {
  for (const ok of ['8N7A6D5EE7', ' 8n7a6d5ee7 ', 'ABC123', 'a'.repeat(20)]) assert.ok(isValidTrxId(ok), ok);
  for (const bad of ['', '   ', 'abc', 'ABC12', 'has space1', 'TRX-12345', 'a'.repeat(21), 'DUMMY-1700000000000', 'ID\n12345']) assert.ok(!isValidTrxId(bad), JSON.stringify(bad));
  assert.equal(normalizeTrxId(' 8n7a6d5ee7 '), '8N7A6D5EE7');
});

test('online and cash amounts: older bookings were all online, a half-payment booking splits', () => {
  assert.equal(onlineAmount({ totalAmount: 1000 }), 1000);
  assert.equal(cashAtVenue({ totalAmount: 1000 }), 0);
  assert.equal(onlineAmount({ totalAmount: 1000, depositAmount: 500, balanceDue: 500 }), 500);
  assert.equal(cashAtVenue({ totalAmount: 1000, depositAmount: 500, balanceDue: 500 }), 500);
  assert.equal(cashNote({ totalAmount: 1000, depositAmount: 500, balanceDue: 500 }), 'Pay BDT 500 in cash at the ground');
  assert.equal(cashNote({ totalAmount: 1000, depositAmount: 1000, balanceDue: 0 }), '');
  assert.equal(cashNote({ totalAmount: 1000 }), '');
});

test('the checkout estimate: full is all online, half rounds the online part up and never loses a taka', () => {
  assert.deepEqual(estimateSplit(1000, 'full'), { online: 1000, cash: 0 });
  assert.deepEqual(estimateSplit(1000, undefined), { online: 1000, cash: 0 });
  assert.deepEqual(estimateSplit(1000, 'half'), { online: 500, cash: 500 });
  assert.deepEqual(estimateSplit(999, 'half'), { online: 500, cash: 499 });
  assert.deepEqual(estimateSplit(0, 'half'), { online: 0, cash: 0 });
  assert.deepEqual(estimateSplit(-5, 'half'), { online: 0, cash: 0 });
  for (const t of [1, 7, 333, 1001]) { const s = estimateSplit(t, 'half'); assert.equal(s.online + s.cash, t); }
});

test('a booking is in exactly one phase, and the badge says what the player should do', () => {
  const pend = { status: 'pending_payment', paymentStatus: 'unpaid' };
  assert.equal(paymentPhase(pend), 'pay');
  assert.equal(paymentPhase({ ...pend, paymentNote: 'No payment found.' }), 'retry');
  assert.equal(paymentPhase({ ...pend, paymentStatus: 'submitted' }), 'review');
  assert.equal(paymentPhase({ status: 'confirmed', paymentStatus: 'paid' }), 'done');
  assert.equal(paymentPhase({ status: 'completed', paymentStatus: 'paid' }), 'done');
  assert.equal(paymentPhase({ status: 'cancelled', paymentStatus: 'unpaid' }), 'closed');
  // A cancelled booking is closed even if a note or a submission is still on it.
  assert.equal(paymentPhase({ status: 'cancelled', paymentStatus: 'submitted', paymentNote: 'x' }), 'closed');

  assert.deepEqual(bookingBadge(pend), { label: 'Awaiting payment', variant: 'pending' });
  assert.deepEqual(bookingBadge({ ...pend, paymentStatus: 'submitted' }), { label: 'Payment under review', variant: 'pending' });
  assert.deepEqual(bookingBadge({ ...pend, paymentNote: 'x' }), { label: 'Payment not verified', variant: 'pending' });
  assert.deepEqual(bookingBadge({ status: 'confirmed', paymentStatus: 'paid' }), { label: '● Confirmed', variant: 'confirmed' });
  assert.deepEqual(bookingBadge({ status: 'completed', paymentStatus: 'paid' }), { label: 'Completed', variant: 'completed' });
  assert.deepEqual(bookingBadge({ status: 'cancelled', paymentStatus: 'unpaid' }), { label: 'Cancelled', variant: 'cancelled' });
});

test('the hold time is shown only while the slot is still held', () => {
  const now = new Date('2030-01-01T10:00:00');
  assert.equal(holdUntil(undefined, now), '');
  assert.equal(holdUntil('not a date', now), '');
  assert.equal(holdUntil(new Date('2030-01-01T09:59:00'), now), '', 'already past');
  assert.equal(holdUntil(new Date('2030-01-01T18:45:00'), now), '6:45 PM');
  assert.match(holdUntil(new Date('2030-01-02T08:00:00'), now), /2 Jan, 8:00 AM/, 'a later day includes the date');
});
