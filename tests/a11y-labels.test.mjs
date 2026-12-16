// ET-059: every icon-only button must have a spoken label, or a screen-reader user hears just "button".
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../src', import.meta.url));

// Buttons that have no onPress at all today (dead controls). Labelling them would announce an
// action that does nothing, so they are listed here until the control is wired up or removed.
const KNOWN_DEAD_CONTROLS = new Set([
  'features/owner/screens/ManualBookingScreen.tsx', // settings icon, no handler
  'features/player/screens/MyBookingsScreen.tsx',   // "..." icon, no handler
]);

function* tsxFiles(dir) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) yield* tsxFiles(p);
    else if (p.endsWith('.tsx')) yield p;
  }
}

function unlabelledIconOnlyButtons(source) {
  const hits = [];
  const re = /<(TouchableOpacity|Pressable)\b([\s\S]*?)>([\s\S]*?)<\/\1>/g;
  let m;
  while ((m = re.exec(source))) {
    const [, , attrs, body] = m;
    if (/accessibilityLabel/.test(attrs)) continue; // a role alone does not name a button
    const withoutIcons = body.replace(/<Icon\b[^>]*\/>/g, '');
    if (/<Icon\b/.test(body) && !/<(Text|AppText)\b/.test(withoutIcons)) hits.push(source.slice(0, m.index).split('\n').length);
  }
  return hits;
}

test('no icon-only button is missing an accessibilityLabel', () => {
  const offenders = [];
  for (const file of tsxFiles(root)) {
    const rel = relative(root, file).split(sep).join('/');
    if (KNOWN_DEAD_CONTROLS.has(rel)) continue;
    for (const line of unlabelledIconOnlyButtons(readFileSync(file, 'utf8'))) offenders.push(`${rel}:${line}`);
  }
  assert.deepEqual(offenders, [], `Add accessibilityRole="button" and accessibilityLabel to:\n${offenders.join('\n')}`);
});

test('the scanner itself spots a missing label and accepts a present one', () => {
  const bad = '<TouchableOpacity onPress={go}>\n  <Icon name="close" size={20} />\n</TouchableOpacity>';
  const good = '<TouchableOpacity onPress={go} accessibilityLabel="Close">\n  <Icon name="close" size={20} />\n</TouchableOpacity>';
  const text = '<TouchableOpacity onPress={go}><Icon name="x" /><Text>Close</Text></TouchableOpacity>';
  assert.equal(unlabelledIconOnlyButtons(bad).length, 1);
  assert.equal(unlabelledIconOnlyButtons(good).length, 0);
  assert.equal(unlabelledIconOnlyButtons(text).length, 0);
});

// ET-059: a text field must be named for a screen reader. The placeholder disappears once the user types
// and is often an example ("e.g. 1200"), so every raw TextInput carries its own accessibilityLabel.
test('every TextInput has an accessibilityLabel', () => {
  const offenders = [];
  for (const file of tsxFiles(root)) {
    const source = readFileSync(file, 'utf8');
    const re = /<TextInput\b(?![A-Za-z])([\s\S]*?)(\/>|(?<!=)>)/g;
    let m;
    while ((m = re.exec(source))) {
      // props are spread into the shared Input component, which supplies the label itself
      if (!/accessibilityLabel/.test(m[1]) && !/\.\.\.props|\{\.\.\.rest\}/.test(m[1])) {
        offenders.push(`${relative(root, file).split(sep).join('/')}:${source.slice(0, m.index).split('\n').length}`);
      }
    }
  }
  assert.deepEqual(offenders, [], `TextInput without accessibilityLabel:\n${offenders.join('\n')}`);
});
