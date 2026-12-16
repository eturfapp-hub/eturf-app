// Reporting a review photo: who may see the button, and what the person is told when it fails.
import test from 'node:test';
import assert from 'node:assert/strict';
import { REVIEW_REPORT_REASONS, canReportPhoto, reportErrorMessage } from '../src/utils/reviewReport.ts';

test('the reasons are exactly the ones the server accepts', () => {
  assert.deepEqual(REVIEW_REPORT_REASONS.map((r) => r.value), ['inappropriate', 'not_this_venue', 'personal_info', 'spam', 'other']);
  assert.ok(REVIEW_REPORT_REASONS.every((r) => r.label.length > 3));
});

test('only a signed-in reader who did not write the review can report', () => {
  assert.equal(canReportPhoto({ isLoggedIn: false, viewerId: null, reviewAuthorId: 'a' }), false, 'guests cannot');
  assert.equal(canReportPhoto({ isLoggedIn: true, viewerId: 'a', reviewAuthorId: 'a' }), false, 'not your own review');
  assert.equal(canReportPhoto({ isLoggedIn: true, viewerId: 'b', reviewAuthorId: 'a' }), true);
  assert.equal(canReportPhoto({ isLoggedIn: true, viewerId: 'b' }), true, 'author unknown: the server still refuses own reviews');
});

test('a repeated report is a thank-you, a signed-out one asks to sign in, anything else shows the real reason', () => {
  assert.match(reportErrorMessage({ status: 409, code: 'ALREADY_REPORTED', message: 'dup' }), /already reported/i);
  assert.match(reportErrorMessage({ code: 'ALREADY_REPORTED' }), /already reported/i);
  assert.match(reportErrorMessage({ status: 401, message: 'Unauthorized' }), /sign in/i);
  assert.equal(reportErrorMessage({ status: 400, message: 'That photo is not on this review' }), 'That photo is not on this review');
  assert.match(reportErrorMessage(new Error('   ')), /try again/i);
  assert.match(reportErrorMessage(undefined), /try again/i);
});
