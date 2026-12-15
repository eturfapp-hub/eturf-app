// ET-071: the booking invoice shown, printed and shared by players and owners.
import test from 'node:test';
import assert from 'node:assert/strict';
import { formatInvoiceDate, formatInvoiceTime, buildInvoiceHtml, printBookingInvoice, shareBookingInvoice } from '../src/utils/bookingInvoice.ts';
import { alerts } from './stubs/react-native.mjs';

const booking = (over = {}) => ({
  bookingId: 'BK-1001', venueName: 'Green Arena', venueAddress: 'Gulshan, Dhaka', pitchName: '5v5 A',
  date: '2026-12-20', startTime: '18:00', endTime: '19:00', paymentStatus: 'paid', paymentMethod: 'bkash',
  paymentRef: 'TX123', totalAmount: 1150, platformFee: 150, createdAt: '2026-12-15T10:00:00.000Z', ...over,
});

test('time formats on a 12-hour clock, including midnight and noon', () => {
  assert.equal(formatInvoiceTime('00:30'), '12:30 AM');
  assert.equal(formatInvoiceTime('12:00'), '12:00 PM');
  assert.equal(formatInvoiceTime('18:05'), '06:05 PM');
  assert.equal(formatInvoiceTime('09:00'), '09:00 AM');
  assert.equal(formatInvoiceTime('soon'), 'soon', 'unparseable input is shown as is');
});

test('date formats, and an invalid date is shown as is', () => {
  assert.match(formatInvoiceDate('2026-12-20'), /20 Dec 2026/);
  assert.equal(formatInvoiceDate('not-a-date'), 'not-a-date');
});

test('invoice shows the fee split and the total for a paid booking', () => {
  const html = buildInvoiceHtml(booking());
  assert.match(html, /PAID/);
  assert.match(html, /bKash \(TX123\)/);
  assert.match(html, /Pitch rental[\s\S]*BDT 1,000/);
  assert.match(html, /Platform fee[\s\S]*BDT 150/);
  assert.match(html, /Total Paid[\s\S]*BDT 1,150/);
});

test('invoice for staff without the fee split shows the total only, never an invented fee', () => {
  const html = buildInvoiceHtml(booking({ platformFee: undefined }));
  assert.doesNotMatch(html, /Platform fee/);
  assert.doesNotMatch(html, /Pitch rental/);
  assert.match(html, /BDT 1,150/);
});

test('invoice status badge: refunded, and anything unknown reads as unpaid', () => {
  assert.match(buildInvoiceHtml(booking({ paymentStatus: 'refunded' })), /REFUNDED/);
  assert.match(buildInvoiceHtml(booking({ paymentStatus: 'weird' })), /UNPAID/);
});

test('invoice escapes user-controlled text (venue, pitch, reference)', () => {
  const html = buildInvoiceHtml(booking({
    venueName: '<script>alert(1)</script>', venueAddress: '"><img src=x onerror=alert(2)>',
    pitchName: '<b>x</b>', paymentRef: '<i>ref</i>',
  }));
  assert.doesNotMatch(html, /<script>alert/);
  assert.doesNotMatch(html, /<img src=x/);
  assert.doesNotMatch(html, /<b>x<\/b>/);
  assert.doesNotMatch(html, /<i>ref<\/i>/);
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
});

test('print: a failure alerts the user', async () => {
  alerts.length = 0;
  await printBookingInvoice(booking());
  assert.equal(alerts.length, 0, 'normal print shows no alert');
  await printBookingInvoice(null);
  assert.equal(alerts.length, 1, 'a real failure is reported');
  assert.equal(alerts[0][0], 'Print failed');
});

test('share: a failure alerts the user', async () => {
  alerts.length = 0;
  await shareBookingInvoice(null);
  assert.equal(alerts[0][0], 'Share failed');
});
