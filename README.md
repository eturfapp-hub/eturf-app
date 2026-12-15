# Eturf Mobile App

Expo (SDK 54), React Native and TypeScript client for **Player** and **Owner** workflows, plus a **Staff** panel for people an owner has assigned to a venue (staff are part of the launch, decision D-03).

## Documentation

- [docs/PRODUCTION_CONFIG.md](./docs/PRODUCTION_CONFIG.md): release configuration (API URL, EAS profiles, Maps key, `google-services.json`, deep links).
- The backend's generated route reference is `../eturf-backend/docs/API_REFERENCE.md`; the app's contract test checks every `api.*` call against the backend route manifest.
- `docs/archive/backend-spec.html` is the original (v2) backend design plan, kept for history with a warning banner. It predates Firebase-free sign-in, staff, sessions and most of the API. Do not treat it as a contract.
- Project planning documents (decisions, overview, roadmap, audit, changelog) live in the workspace root next to this repository and are not part of it. When documents disagree, trust the source code.

## Current state

- **Sign-in:** email one-time codes (`AUTH_USE_EMAIL` in `src/config.ts` is the switch). Phone codes only work once the backend has an SMS provider; until then the backend answers `503 SMS_NOT_CONFIGURED`.
- **Session:** the access and refresh tokens are kept in the device keychain (`expo-secure-store`), never in AsyncStorage. A 401 renews the session once and retries; if renewal fails the user is signed out. Old plaintext tokens are migrated and wiped.
- **Roles:** player and owner navigators, and a staff view with permission-gated tabs and buttons (Reports needs `view_financials`; the server enforces the same rules).
- **Errors:** failed loads show an error state with "Try again"; forms that prefill saved data refuse to save over data that failed to load.
- **Payments:** no payment gateway is integrated, so checkout does not take real payment yet.
- **Mock mode:** `EXPO_PUBLIC_MOCK_MODE=true` switches to offline mock data for development. Mock behaviour is not evidence that a workflow works against the backend.
- **API URL:** `EXPO_PUBLIC_API_URL`. A release build refuses to start unless it is a public https address; `http://localhost:4000` is a development default only.
- A passing build or test does not mean a workflow has been tried on a device. Nothing here has been run on a phone or emulator by the automated checks.

## Local development

```bash
npm ci --ignore-scripts   # install without running dependency scripts
npm start                 # Expo dev server
```

Set `EXPO_PUBLIC_API_URL` for the backend you are testing against.

## Checks

| Command | What it does |
|---|---|
| `npm run type-check` | `tsc --noEmit` |
| `npm run lint` | ESLint |
| `npm test` | Unit tests (`node:test`): API client, session storage, stores, validation, invoice, accessibility labels, contrast, large-text and the backend contract |
| `npm run contract:sync` | Copy the backend's `contract/routes.json` into `tests/contract/` before running the contract test |

CI (`.github/workflows`) runs type-check, lint, tests, an Android bundle build, `npm audit` and the payload guard.
