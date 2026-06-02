# PitchPerfect BD — React Native App

Football turf booking marketplace for Bangladesh.

## Stack
- **Expo** (managed workflow) + TypeScript
- **React Navigation v6** (Stack + Bottom Tabs)
- **Zustand** for state management
- **Firebase** *(not wired yet — see `src/services/firebase.ts`)*

## Getting Started

```bash
# 1. Install dependencies
npm install

# 2. Start Expo dev server
npm start

# 3. Open on device
#    iOS:     press i  (or scan QR with Expo Go)
#    Android: press a  (or scan QR with Expo Go)
```

## Folder Structure

```
src/
├── components/
│   ├── ui/           # Button, AppText, Input, Badge — primitive components
│   └── shared/       # PlaceholderScreen, VenueCard (coming)
├── features/
│   ├── auth/screens/ # WelcomeScreen ✅  |  PhoneLogin, OTP, RoleSelect, ProfileSetup 🚧
│   ├── player/screens/ # Home, GroundDetails, MyBookings, Friends, Profile… 🚧
│   └── owner/screens/  # OwnerDashboard, SlotManagement, AddGround… 🚧
├── navigation/       # RootNavigator → AuthNavigator / PlayerNavigator / OwnerNavigator
├── store/            # authStore (Zustand)
├── theme/            # colors, typography, spacing — single source of truth
├── types/            # navigation params + domain model types
├── hooks/            # useTheme
├── services/         # firebase.ts (placeholder), auth.service.ts (placeholder)
└── constants/        # app-wide constants
```

## Status

| Screen | Status |
|--------|--------|
| Welcome Screen | ✅ Implemented |
| Phone Login | 🚧 Placeholder |
| OTP Verification | 🚧 Placeholder |
| Role Selection | 🚧 Placeholder |
| Profile Setup | 🚧 Placeholder |
| Home / Marketplace | 🚧 Placeholder |
| Ground Details | 🚧 Placeholder |
| My Bookings | 🚧 Placeholder |
| Rate Your Match | 🚧 Placeholder |
| Friends | 🚧 Placeholder |
| Profile | 🚧 Placeholder |
| Owner Dashboard | 🚧 Placeholder |
| Slot Management | 🚧 Placeholder |
| Add Ground | 🚧 Placeholder |

## Connecting Firebase (later)

1. Create Firebase project at console.firebase.google.com
2. Add iOS + Android apps, download config files
3. Run: `expo install @react-native-firebase/app @react-native-firebase/auth @react-native-firebase/firestore`
4. Update `src/services/firebase.ts` with your config
5. Flip `FIREBASE_READY = true`
