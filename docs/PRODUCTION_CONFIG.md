# Production configuration (ET-055)

What a release build needs, and the steps only the account owner can do. Nothing here contains a secret.

## 1. API address (done in code, needs one value from you)

* Release builds read `EXPO_PUBLIC_API_URL` and **refuse to start** unless it is a public `https://` address.
  There is no localhost fallback in a release build (`src/utils/apiUrl.ts`).
* Development builds fall back to `http://localhost:4000` when it is unset.
* Set it per build profile in the EAS environment (expo.dev → your project → *Environment variables*), once for
  `preview` (staging API) and once for `production`. The profiles are in `eas.json`; they select the matching
  environment and force `EXPO_PUBLIC_MOCK_MODE=false`.
* Value = the server **root**, e.g. `https://<your-api-host>`. The app adds `/api/v1` itself.
* `EXPO_PUBLIC_*` values are compiled into the app and are public. Never put a secret in one.

Check before every release: `eas build --profile preview` against staging, then log in and book a slot over TLS.
The backend must allow the app's requests (CORS does not apply to native apps, but `TRUST_PROXY` and the host's
TLS must be correct).

## 2. Restrict the API keys (console steps, not code)

The Google Maps key is embedded in the app by design, so it is only safe if it is restricted.

| Key | Where | Restrict to |
|---|---|---|
| Google Maps (Android) | `app.json` → `android.config.googleMaps.apiKey` | Google Cloud Console → Credentials → *Android apps*: package `com.eturf.app` + the SHA-1 of the **release** signing key (and the Play App Signing key once on Play), and only the *Maps SDK for Android* API |
| Google Maps (iOS), if used | not configured yet | iOS bundle id `com.eturf.app`, *Maps SDK for iOS* only |
| Firebase (`google-services.json`) | Firebase console | The Android app entry for `com.eturf.app`; keep App Check in mind if you use Firebase services. The `firebase` JS package is unused (audit finding), so no Firebase web key needs to ship |

Rotate any key that was ever committed (see the security task ET-007) before restricting the new one.
`google-services.json` is no longer in git; supply it to EAS as a **file** environment variable (expo.dev → project →
Environment variables → type *file*) and point `android.googleServicesFile` at it when you set up release builds.

## 3. Deep links for `eturf.app` (currently NOT working)

`app.json` declares an Android App Link (`https://eturf.app/v…`, `autoVerify: true`) and an iOS associated domain
(`applinks:eturf.app`). A check on 2026-12-15 found that **none of the association files exist**: all three URLs
below answered `404` with an HTML page.

* `https://eturf.app/.well-known/assetlinks.json`
* `https://eturf.app/.well-known/apple-app-site-association`

Until they exist, Android cannot verify the link, so links open in the browser instead of the app, and iOS universal
links do not work. Both files are served by the website (`eturf-landing`), which is outside the current app/backend
focus, but they need values only you have:

Android `assetlinks.json` (the fingerprint comes from `eas credentials` → Android → the release keystore, plus the
Play App Signing certificate once the app is on Play):

```json
[{
  "relation": ["delegate_permission/common.handle_all_urls"],
  "target": {
    "namespace": "android_app",
    "package_name": "com.eturf.app",
    "sha256_cert_fingerprints": ["<SHA-256 of the release signing certificate>"]
  }
}]
```

iOS `apple-app-site-association` (served with `Content-Type: application/json`, no `.json` extension, no redirect;
the team id is in your Apple Developer account):

```json
{ "applinks": { "details": [{ "appIDs": ["<TEAMID>.com.eturf.app"], "components": [{ "/": "/v/*" }] }] } }
```

Verify after deploying: `curl -i https://eturf.app/.well-known/assetlinks.json` must return `200` and
`application/json`; on a device run `adb shell pm get-app-links com.eturf.app` and expect `verified`.

## 4. Launch market

The app is restricted to a **Sylhet pilot** by default (decision D-01). Set `EXPO_PUBLIC_LAUNCH_CITY` in the EAS environment to another city, or to an empty string to show all of Bangladesh. The venue list, the location label and the search sheet all read this one value (`src/config.ts`).

## 4b. Online payments (set these before launch)

There is no payment gateway yet. Players pay by bKash or Nagad and send the transaction ID; an admin confirms it. **Nobody can book until an admin sets where to send the money:**

```
PUT /api/v1/admin/platform-config/payment-settings
{ "bkashNumber": "01XXXXXXXXX", "nagadNumber": "", "instructions": "Use Send Money.", "reviewHours": 24 }
```

A method with an empty number is hidden in the app; with both empty the checkout says online booking is not available. Check the admin queue (`GET /admin/payment-reviews`) at least once a day, because an unchecked payment is released after `reviewHours`. Owners choose full or half payment in Edit Ground. Full rules: the backend's `docs/payments.md`.

## 5. Crash and error reporting

The app records errors through `src/utils/monitoring.ts`: an error boundary around the whole app (a render crash shows a "Try again" screen instead of a blank one), the React Native global handler for uncaught errors, and every API response with status 500 or above. No monitoring service is chosen yet, so reports stay on the device in a small in-memory list and are not sent anywhere.

To connect a service (for example Sentry or Firebase Crashlytics), install its SDK, then call `setErrorReporter((report) => ...)` once at start-up in `App.tsx` and forward the report. Reports are already scrubbed: credential and personal-data keys are redacted, emails, phone-like numbers and tokens are masked in text, request paths have ids masked and no query string, and nothing but strings, numbers and booleans is kept. Do not add user ids, phone numbers or emails to the report context.

Add the SDK only after choosing the provider (open task ET-028) and recording what data it collects in the privacy policy.

## 6. Release checklist

- [ ] `EXPO_PUBLIC_API_URL` set in the EAS `preview` and `production` environments (public https).
- [ ] Maps key restricted to the package name + release SHA-1 and the one API (section 2).
- [ ] `google-services.json` supplied as an EAS file secret; no Firebase/Maps secrets in git history after rotation.
- [ ] `assetlinks.json` and `apple-app-site-association` live and verified (section 3).
- [ ] Preview build installs, logs in, books and pays against staging over TLS.
- [ ] `EXPO_PUBLIC_MOCK_MODE` is `false` in the build (the profiles force it).
