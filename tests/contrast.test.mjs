// ET-059: colour contrast (WCAG 2.1 AA). Text needs 4.5:1, large text and UI component outlines 3:1.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Colors } from '../src/theme/colors.ts';

const lum = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
    .map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; })
    .reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
};
const ratio = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
const check = (pairs, min) => {
  const failures = pairs
    .map(([fg, bg]) => ({ fg, bg, r: ratio(Colors[fg], Colors[bg]) }))
    .filter((p) => p.r < min)
    .map((p) => `${p.fg} ${Colors[p.fg]} on ${p.bg} ${Colors[p.bg]} = ${p.r.toFixed(2)}:1 (needs ${min})`);
  assert.deepEqual(failures, []);
};

const surfaces = ['background', 'pageBg', 'card', 'fieldBg', 'interactive'];

test('body text colours reach 4.5:1 on every surface they are drawn on', () => {
  check(['textPrimary', 'textSecondary'].flatMap((t) => surfaces.map((s) => [t, s])), 4.5);
  check(['textTertiary'].flatMap((t) => ['background', 'pageBg', 'card', 'fieldBg'].map((s) => [t, s])), 4.5);
});

test('links and status colours used as text reach 4.5:1 on their own tinted background and on white', () => {
  check([['textLink', 'background'], ['textLink', 'primaryLight'], ['textDanger', 'background'], ['textDanger', 'errorLight']], 4.5);
  check([['success', 'background'], ['success', 'successLight'], ['warning', 'background'], ['warning', 'warningLight'], ['info', 'background'], ['info', 'infoLight'], ['error', 'background'], ['error', 'errorLight']], 4.5);
  check([['statusConfirmed', 'statusConfirmedBg'], ['statusPending', 'statusPendingBg'], ['statusCancelled', 'statusCancelledBg'], ['statusCompleted', 'statusCompletedBg']], 4.5);
});

test('white text on filled buttons and badges reaches 4.5:1', () => {
  check(['primary', 'primaryDark', 'primaryMid', 'success', 'error', 'info', 'warning', 'statusConfirmed', 'statusPending', 'statusCancelled'].map((f) => ['textInverse', f]), 4.5);
});

test('form-field outlines and the focus ring reach 3:1 against the field', () => {
  check([['borderInput', 'background'], ['borderInput', 'fieldBg'], ['borderFocus', 'background']], 3);
});

test('the helper itself: black on white is 21:1, equal colours are 1:1', () => {
  assert.equal(Math.round(ratio('#000000', '#FFFFFF')), 21);
  assert.equal(ratio('#777777', '#777777'), 1);
});
