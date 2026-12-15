// ET-068: every HTTP call the app makes must exist on the backend. tests/contract/backend-routes.json is a copy of the
// backend's contract/routes.json (refresh it with `npm run contract:sync` when the backend changes its routes).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'tests/contract/backend-routes.json'), 'utf8'));
const norm = (p) => p.replace(/:[A-Za-z0-9_]+/g, ':p');
const served = new Set(manifest.routes.map((r) => `${r.method} ${norm(r.path)}`));

function sourceFiles(dir, acc = []) {
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) sourceFiles(p, acc);
    else if (/\.(ts|tsx)$/.test(f)) acc.push(p);
  }
  return acc;
}

const CALL = /\b(?:api|axios)\.(get|post|put|patch|delete)\s*(?:<[^>(]*>)?\(\s*(`|'|")((?:\\.|(?!\2)[\s\S])*?)\2/g;
const ANY_CALL = /\bapi\.(get|post|put|patch|delete)\s*(?:<[^>(]*>)?\(/g;

const calls = [];
const unanalysable = [];
for (const file of sourceFiles(path.join(root, 'src'))) {
  const text = fs.readFileSync(file, 'utf8');
  const rel = path.relative(root, file).replace(/\\/g, '/');
  let parsed = 0;
  for (const m of text.matchAll(CALL)) {
    parsed += 1;
    // `${API_BASE_URL}/api/v1/auth/refresh` (a call made outside the shared axios instance) -> `/auth/refresh`
    let p = m[3].replace(/^\$\{[^}]*\}\/api\/v1/, '').replace(/\$\{[^}]*\}/g, ':p').split('?')[0];
    calls.push({ file: rel, method: m[1].toUpperCase(), path: p });
  }
  const all = [...text.matchAll(ANY_CALL)].length;
  if (all > [...text.matchAll(/\bapi\.(get|post|put|patch|delete)\s*(?:<[^>(]*>)?\(\s*(`|'|")/g)].length) unanalysable.push(rel);
}

test('the app makes API calls and the route manifest looks sane', () => {
  assert.equal(manifest.basePath, '/api/v1');
  assert.ok(manifest.routes.length > 150, 'manifest has the backend routes');
  assert.ok(calls.length > 80, `found ${calls.length} calls`);
});

test('every API call in the app is served by the backend', () => {
  const missing = calls.filter((c) => !served.has(`${c.method} ${norm(c.path)}`)).map((c) => `${c.method} ${c.path}  (${c.file})`);
  assert.deepEqual(missing, [], 'the app calls routes the backend does not have (or the manifest is stale: npm run contract:sync)');
});

test('every call can be analysed (first argument is a literal path)', () => {
  assert.deepEqual(unanalysable, [], 'build the path inline so the contract test can see it');
});
