# Eturf Mobile App

Expo + React Native + TypeScript client for Player and Owner workflows.

## Project documentation

- [Approved product decisions](../PROJECT_DECISIONS.md)
- [Shared project overview and audit findings](../PROJECT_OVERVIEW.md)
- [Implementation roadmap](../IMPLEMENTATION_ROADMAP.md)
- [Task tracker](../TASK_TRACKER.md)
- [Backend API contract](../eturf-backend/API_DOCUMENTATION.md)

The overview is the current cross-project implementation reference. This README intentionally does not duplicate API endpoint documentation.

## Current implementation notes

- Player and Owner navigators, screens, API services, and an offline mock mode are present.
- The API base URL comes from `EXPO_PUBLIC_API_URL`; the source default is `http://localhost:4000`.
- Email OTP is selected by default in the current app configuration. The phone-input toggle is not wired to the backend phone OTP routes; approved launch authentication requirements are not yet settled.
- Mock-mode behavior is not evidence that a workflow is integrated with the backend.
- Staff is not an approved initial mobile role. A current routing defect sends Staff accounts to the Owner navigation; see the project overview and tracker.
- Presence of a screen or successful build does not mean that workflow is tested or launch-ready.

## Local development

```bash
npm install
npm start
```

Configure the API URL for the target environment before testing against the backend. Do not use a local default for a release build.
