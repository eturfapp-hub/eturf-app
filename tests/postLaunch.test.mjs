// Post-launch features (points at checkout, live ads, check-in): the pure rules behind the screens.
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkoutTotal, priceAfterCoupon, canOfferPoints } from '../src/utils/checkout.ts';
import { adAction, usableAds } from '../src/utils/ads.ts';
import { todayInDhaka, canCheckIn, checkInErrorMessage } from '../src/utils/checkIn.ts';

test('the total is the price less the coupon less the points, never negative, with no invented service charge', () => {
  assert.equal(checkoutTotal({ fee: 1000 }), 1000);
  assert.equal(checkoutTotal({ fee: 1000, couponDiscount: 100 }), 900);
  assert.equal(checkoutTotal({ fee: 1000, couponDiscount: 100, pointsDiscount: 135 }), 765);
  assert.equal(checkoutTotal({ fee: 100, couponDiscount: 500, pointsDiscount: 50 }), 0);
  assert.equal(checkoutTotal({ fee: Number.NaN }), 0);
  assert.equal(priceAfterCoupon(1000, 100), 900, 'points apply after the coupon');
  assert.equal(priceAfterCoupon(50, 500), 0);
});

test('the points option shows only when spending is on and would really save something', () => {
  const p = { enabled: true, availablePoints: 500, takaPerPoint: 1, pointsUsed: 150, discount: 150, payable: 850 };
  assert.equal(canOfferPoints(p), true);
  assert.equal(canOfferPoints({ ...p, enabled: false }), false);
  assert.equal(canOfferPoints({ ...p, pointsUsed: 0, discount: 0 }), false);
  assert.equal(canOfferPoints(null), false);
});

test('an ad opens its venue or an https link and nothing else', () => {
  assert.deepEqual(adAction({ targetType: 'venue', targetId: 'v1' }), { kind: 'venue', venueId: 'v1' });
  assert.deepEqual(adAction({ targetType: 'pitch', targetId: 'v1' }), { kind: 'venue', venueId: 'v1' });
  assert.deepEqual(adAction({ targetType: 'external_link', targetUrl: 'https://eturf.app/x' }), { kind: 'link', url: 'https://eturf.app/x' });
  assert.equal(adAction({ targetType: 'external_link', targetUrl: 'http://eturf.app/x' }), null);
  assert.equal(adAction({ targetType: 'external_link', targetUrl: 'javascript:alert(1)' }), null);
  assert.equal(adAction({ targetType: 'external_link', targetUrl: 'intent://x#Intent;end' }), null);
  assert.equal(adAction({ targetType: 'venue' }), null);
});

test('unusable ads are dropped and garbage input never throws', () => {
  const good = { adId: 'a', title: 't', imageUrl: 'https://img.test/a.jpg', targetType: 'venue', targetId: 'v' };
  assert.deepEqual(usableAds([good, { ...good, adId: 'b', imageUrl: 'http://img.test/b.jpg' }, { ...good, adId: 'c', targetId: undefined }, null, 5, { adId: 1 }]), [good]);
  assert.deepEqual(usableAds(undefined), []); assert.deepEqual(usableAds({ ads: [] }), []);
});

test('today in Dhaka rolls over at 18:00 UTC, not midnight UTC', () => {
  assert.equal(todayInDhaka(new Date('2026-12-16T17:59:59Z')), '2026-12-16');
  assert.equal(todayInDhaka(new Date('2026-12-16T18:00:00Z')), '2026-12-17');
  assert.equal(todayInDhaka(new Date('2026-12-31T20:00:00Z')), '2027-01-01');
});

test('check-in is offered only for a confirmed real booking dated today that is not already checked in', () => {
  const b = { status: 'confirmed', date: '2026-12-16' };
  assert.equal(canCheckIn(b, '2026-12-16'), true);
  assert.equal(canCheckIn({ ...b, date: '2026-12-17' }, '2026-12-16'), false);
  assert.equal(canCheckIn({ ...b, status: 'pending_payment' }, '2026-12-16'), false);
  assert.equal(canCheckIn({ ...b, status: 'cancelled' }, '2026-12-16'), false);
  assert.equal(canCheckIn({ ...b, status: 'completed' }, '2026-12-16'), false);
  assert.equal(canCheckIn({ ...b, category: 'maintenance' }, '2026-12-16'), false);
  assert.equal(canCheckIn({ ...b, checkedInAt: '2026-12-16T10:00:00Z' }, '2026-12-16'), false);
});

test('check-in failures are explained in plain words', () => {
  assert.match(checkInErrorMessage({ code: 'ALREADY_CHECKED_IN' }), /already/i);
  assert.match(checkInErrorMessage({ code: 'NOT_TODAY' }), /today/i);
  assert.match(checkInErrorMessage({ code: 'NOT_CONFIRMED' }), /confirmed/i);
  assert.equal(checkInErrorMessage({ message: 'Access denied' }), 'Access denied');
  assert.match(checkInErrorMessage(undefined), /try again/i);
});
