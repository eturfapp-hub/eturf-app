/**
 * Navigation type definitions.
 * Every screen and its params are declared here — no more any-typed navigation.
 */
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

// ── Root ─────────────────────────────────────────────────────────────────────
export type RootStackParamList = {
  Auth:   undefined;
  Player: undefined;
  Owner:  undefined;
};

// ── Auth Stack ────────────────────────────────────────────────────────────────
export type AuthStackParamList = {
  Welcome:      undefined;
  PhoneLogin:   undefined;
  OTP:          { phone: string };
  RoleSelect:   undefined;
  ProfileSetup: { role: 'player' | 'owner' };
};

// ── Player Bottom Tabs ────────────────────────────────────────────────────────
export type PlayerTabParamList = {
  HomeTab:     undefined;
  ExploreTab:  undefined;
  BookingsTab: undefined;
  ProfileTab:  undefined;
};

// ── Booking flow params (shared by Home & Explore stacks) ────────────────────
export type BookingCheckoutParams = {
  venueId:   string;
  pitchId:   string;
  slotId:    string;
  date:      string;
};

// ── Player Stacks (nested inside tabs) ───────────────────────────────────────
export type PlayerHomeStackParamList = {
  Home:           undefined;
  Notifications:  undefined;
  GroundDetails:  { venueId: string };
  BookingCheckout:BookingCheckoutParams;
  BookingConfirm: { bookingId: string };
  RateMatch:      { bookingId: string };
};

export type PlayerExploreStackParamList = {
  Explore:        undefined;
  GroundDetails:  { venueId: string };
  BookingCheckout:BookingCheckoutParams;
  BookingConfirm: { bookingId: string };
};

export type PlayerBookingsStackParamList = {
  MyBookings:   undefined;
  RateMatch:    { bookingId: string };
};

export type PlayerProfileStackParamList = {
  Profile:        undefined;
  EditProfile:    undefined;
  Friends:        undefined;
  Points:         undefined;
  ReferralCode:   undefined;
  Offers:         undefined;
  Favorites:      undefined;
  Support:        undefined;
  OwnerVerifyIdentity: undefined;
  OwnerGroundDetails:  undefined;
};

// ── Owner Bottom Tabs ─────────────────────────────────────────────────────────
export type OwnerTabParamList = {
  DashboardTab:  undefined;
  BookingsTab:   undefined;
  ReportsTab:    undefined;
  SettingsTab:   undefined;
};

export type OwnerDashboardStackParamList = {
  OwnerDashboard:  undefined;
  SlotManagement:  { venueId: string };
  AddGround:       undefined;
  EditGround:      { venueId: string };
  ManagePitches:   { venueId: string };
};

// ── Screen prop helpers (use these in screen components) ──────────────────────
export type AuthScreenProps<T extends keyof AuthStackParamList> =
  NativeStackScreenProps<AuthStackParamList, T>;

export type PlayerHomeScreenProps<T extends keyof PlayerHomeStackParamList> =
  NativeStackScreenProps<PlayerHomeStackParamList, T>;

export type PlayerExploreScreenProps<T extends keyof PlayerExploreStackParamList> =
  NativeStackScreenProps<PlayerExploreStackParamList, T>;

export type PlayerBookingsScreenProps<T extends keyof PlayerBookingsStackParamList> =
  NativeStackScreenProps<PlayerBookingsStackParamList, T>;

export type PlayerProfileScreenProps<T extends keyof PlayerProfileStackParamList> =
  NativeStackScreenProps<PlayerProfileStackParamList, T>;

export type OwnerScreenProps<T extends keyof OwnerDashboardStackParamList> =
  NativeStackScreenProps<OwnerDashboardStackParamList, T>;
