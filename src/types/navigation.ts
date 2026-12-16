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
  OTP:          { contact: string };
  ProfileSetup: { contact: string } | undefined;
};

// ── Player Bottom Tabs ────────────────────────────────────────────────────────
export type PlayerTabParamList = {
  HomeTab:     undefined;
  NearMeTab:   undefined;
  BookingsTab: undefined;
  ProfileTab:  undefined;
};

// ── Booking flow params ──────────────────────────────────────────────────────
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
  BookingPayment: { bookingId: string };
  BookingConfirm: { bookingId: string; receiptEmailSent?: boolean };
  RateMatch:      { bookingId: string };
};

export type PlayerNearMeStackParamList = {
  NearMe:         undefined;
  GroundDetails:  { venueId: string };
  BookingCheckout:BookingCheckoutParams;
  BookingPayment: { bookingId: string };
  BookingConfirm: { bookingId: string; receiptEmailSent?: boolean };
  RateMatch:      { bookingId: string };
};

export type PlayerBookingsStackParamList = {
  MyBookings:   undefined;
  BookingPayment: { bookingId: string };
  RateMatch:    { bookingId: string };
};

export type PlayerProfileStackParamList = {
  Profile:        undefined;
  EditProfile:    undefined;
  ChangeEmail:    undefined;
  StaffInvitations: undefined;
  Friends:        undefined;
  Points:         undefined;
  ReferralCode:   undefined;
  Favorites:      undefined;
  Support:        undefined;
  SupportTopic:   { topicId: string };
  SupportArticle: { articleId: string };
  LegalDocuments: undefined;
  Legal:          { doc: 'privacy' | 'terms' };
  OwnerVerifyIdentity: undefined;
  OwnerGroundDetails:  undefined;
};

// ── Owner Bottom Tabs ─────────────────────────────────────────────────────────
export type OwnerTabParamList = {
  DashboardTab:  undefined;
  GroundsTab:    undefined;
  ReportsTab:    undefined;
  SettingsTab:   undefined;
};

export type OwnerGroundsStackParamList = {
  MyGrounds:          undefined;
  OwnerGroundDetails: { venueId: string };
  AddGround:          undefined;
  EditGround:         { venueId: string };
};

export type OwnerDashboardStackParamList = {
  OwnerDashboard:       undefined;
  OwnerNotifications:   undefined;
  SlotManagement:       { venueId: string };
  ManualBooking:        { venueId: string; pitchId: string; slotId: string; pitchName: string; date: string; startTime: string; endTime: string; rate: number };
  ManualBookingSuccess: { bookingId: string; bookingRef?: string; teamName: string; timeSlot: string; date: string; pitchName: string; paid: boolean };
  AddGround:            undefined;
  EditGround:           { venueId: string };
  MyGrounds:            undefined;
  OwnerGroundDetails:   { venueId: string };
  BookingHistory:       undefined;
  OwnerReviews:         { venueId?: string } | undefined;
};

export type OwnerBookingsStackParamList = {
  BookingHistory: undefined;
};

export type OwnerSettingsStackParamList = {
  OwnerSettings:      undefined;
  SecuritySettings:   undefined;
  PayoutMethods:      undefined;
  MFSGateways:        undefined;
  AddBankAccount:     undefined;
  EditPayoutDetails:  { methodId: string };
  OwnerEditProfile:   undefined;
  ChangeEmail:        undefined;
  MyGrounds:          undefined;
  AddGround:          undefined;
  EditGround:         { venueId: string };
  OwnerGroundDetails: { venueId: string };
  OwnerReviews:       { venueId?: string } | undefined;
  TaxDocuments:       undefined;
  BusinessDetails:    undefined;
  StaffManagement:    undefined;
  ContactSupport:     undefined;
  Legal:              { doc: 'privacy' | 'terms' };
};

// ── Screen prop helpers (use these in screen components) ──────────────────────
export type AuthScreenProps<T extends keyof AuthStackParamList> =
  NativeStackScreenProps<AuthStackParamList, T>;

export type PlayerHomeScreenProps<T extends keyof PlayerHomeStackParamList> =
  NativeStackScreenProps<PlayerHomeStackParamList, T>;

export type PlayerNearMeScreenProps<T extends keyof PlayerNearMeStackParamList> =
  NativeStackScreenProps<PlayerNearMeStackParamList, T>;

export type PlayerBookingsScreenProps<T extends keyof PlayerBookingsStackParamList> =
  NativeStackScreenProps<PlayerBookingsStackParamList, T>;

export type PlayerProfileScreenProps<T extends keyof PlayerProfileStackParamList> =
  NativeStackScreenProps<PlayerProfileStackParamList, T>;

export type OwnerScreenProps<T extends keyof OwnerDashboardStackParamList> =
  NativeStackScreenProps<OwnerDashboardStackParamList, T>;

export type OwnerBookingsScreenProps<T extends keyof OwnerBookingsStackParamList> =
  NativeStackScreenProps<OwnerBookingsStackParamList, T>;

export type OwnerSettingsScreenProps<T extends keyof OwnerSettingsStackParamList> =
  NativeStackScreenProps<OwnerSettingsStackParamList, T>;

export type OwnerGroundsScreenProps<T extends keyof OwnerGroundsStackParamList> =
  NativeStackScreenProps<OwnerGroundsStackParamList, T>;
