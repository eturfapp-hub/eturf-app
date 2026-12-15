// ET-054 (D-01): the launch market is a Sylhet pilot, configurable, and the app no longer hard-codes it.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { resolveLaunchCity, launchLocationLabel } from '../src/utils/launchCity.ts';

test('defaults to the Sylhet pilot when the variable is not set', () => {
  assert.equal(resolveLaunchCity(undefined), 'Sylhet');
  assert.equal(launchLocationLabel('Sylhet'), 'Sylhet, Bangladesh');
});

test('another city can be configured and is trimmed and length-limited', () => {
  assert.equal(resolveLaunchCity('  Dhaka '), 'Dhaka');
  assert.equal(resolveLaunchCity('x'.repeat(100)).length, 40);
});

test('an empty value means all of Bangladesh', () => {
  assert.equal(resolveLaunchCity(''), undefined);
  assert.equal(resolveLaunchCity('   '), undefined);
  assert.equal(launchLocationLabel(undefined), 'Bangladesh');
});

test('no screen or service hard-codes the city any more', () => {
  for (const f of ['src/services/data.service.ts', 'src/features/player/screens/HomeScreen.tsx', 'src/features/player/components/ExploreSearchSheet.tsx']) {
    const text = fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
    assert.ok(!/['"`]Sylhet/.test(text), `${f} still contains a literal Sylhet`);
    assert.ok(text.includes('config'), `${f} should read the launch city from config`);
  }
});
