// Lets Node's built-in TypeScript stripping load this app's extensionless relative imports
// (e.g. './phoneValidation' -> './phoneValidation.ts'), and swaps the native-only packages for the
// in-memory stand-ins in tests/stubs. Test-only; the app itself is bundled by Metro.
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const STUBS = {
  'expo-secure-store': 'secure-store.mjs',
  '@react-native-async-storage/async-storage': 'async-storage.mjs',
  'react-native': 'react-native.mjs',
  'expo-print': 'expo-print.mjs',
  'expo-sharing': 'expo-sharing.mjs',
};

export async function resolve(specifier, context, nextResolve) {
  if (STUBS[specifier]) {
    return { url: new URL(`./stubs/${STUBS[specifier]}`, import.meta.url).href, shortCircuit: true };
  }
  if (/^\.\.?\//.test(specifier) && !/\.[cm]?[jt]sx?$/.test(specifier) && context.parentURL?.startsWith('file:')) {
    const candidate = new URL(specifier + '.ts', context.parentURL);
    if (existsSync(fileURLToPath(candidate))) return nextResolve(candidate.href, context);
  }
  return nextResolve(specifier, context);
}
