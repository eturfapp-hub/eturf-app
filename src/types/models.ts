/**
 * Domain model types — mirror the Firestore schema.
 * Keep in sync with the DB schema document.
 */

export type UserRole = 'player' | 'owner' | 'staff' | 'admin';

export interface User {
  uid:           string;
  phone:         string;
  name:          string;
  profilePhoto?: string;
  email?:        string;
  role:          UserRole;
  city?:         string;
  isVerified:    boolean;
  isBlocked:     boolean;
  referralCode:  string;
  referredBy?:   string;
  totalPoints:   number;
  totalBookings: number;
  createdAt:     Date;
  updatedAt:     Date;
}

export interface Venue {
  venueId:       string;
  ownerId:       string;
  name:          string;
  description:   string;
  address:       string;
  addressDetails?: { street?: string; area?: string; city?: string; landmark?: string };
  location:      { latitude: number; longitude: number };
  city:          string;
  division?:     string;
  district?:     string;
  thana?:        string;
  street?:       string;
  autoGenerateSlots?: boolean;
  slotStartTime?: string;
  slotEndTime?:   string;
  pitches?:      Pitch[];
  coverImage:    string;
  images:        string[];
  amenities:     AmenityType[];
  dayRate:       number;
  nightRate:     number;
  /** 'full': the whole price is paid online. 'half': about half online and the rest in cash at the ground (D-22). */
  paymentPolicy?: 'full' | 'half';
  avgRating:     number;
  avgAuthenticityRating: number;
  avgVisibilityRating:   number;
  avgHygieneRating:      number;
  avgFacilityRating:     number;
  avgServiceRating:      number;
  totalReviews:  number;
  gallery?:      string[];
  distanceKm?:   number;
  nextAvailable?: string;
  isFavorited?:  boolean;
  badge?:        'popular' | 'open_now' | null;
  status:        VenueStatus;
  isApproved:    boolean;
  pitchCount:    number;
  occupancyRate: number;
  createdAt:     Date;
}

export type VenueStatus = 'pending' | 'active' | 'inactive' | 'suspended' | 'rejected';

// Backend accepts any string (z.array(z.string())) — not a closed enum.
export type AmenityType = string;

export interface Pitch {
  pitchId:          string;
  venueId:          string;
  name:             string;
  type:             '5-a-side' | '7-a-side' | '11-a-side';
  surface:          'artificial' | 'grass' | 'futsal';
  defaultDayRate:   number;
  defaultNightRate: number;
  isActive:         boolean;
}

export type SlotStatus = 'available' | 'booked' | 'reserved' | 'inactive';

export interface Slot {
  slotId:         string;
  pitchId:        string;
  venueId:        string;
  date:           string;   // YYYY-MM-DD
  startTime:      string;   // HH:mm
  endTime:        string;   // HH:mm
  durationMinutes:number;
  price:          number;
  isNightRate:    boolean;
  status:         SlotStatus;
  bookingId?:     string;
  reservedUntil?: Date;
  reservedBy?:    string;
}

export type BookingStatus = 'pending_payment' | 'confirmed' | 'cancelled' | 'completed';
/** 'submitted': the player sent a transaction ID and an admin has not yet checked it against the money received. */
export type PaymentStatus = 'unpaid' | 'submitted' | 'paid' | 'refunded';
export type PaymentMethod = 'bkash' | 'nagad' | 'card' | 'cash';

export interface Booking {
  bookingId:     string;
  bookingRef?:   string;
  code?:         string;
  playerName?:   string;
  playerId:      string;
  venueId:       string;
  pitchId:       string;
  slotId:        string;
  venueName:     string;
  venueAddress:  string;
  venueCoverImage?: string;
  pitchName:     string;
  date:          string;
  startTime:     string;
  endTime:       string;
  totalAmount:   number;
  platformFee:   number;
  ownerPayout:   number;
  status:        BookingStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  paymentRef?:   string;
  /** How the venue takes payment, and the split it produced (D-22). Absent on older bookings: all of it was online. */
  paymentPolicy?: 'full' | 'half';
  depositAmount?: number;
  balanceDue?:    number;
  trxId?:        string;
  /** Why an admin could not verify the last transaction ID. */
  paymentNote?:  string;
  category?:     'walk-in' | 'maintenance';
  teamName?:     string;
  phone?:        string;
  cancelledBy?:  string;
  cancelReason?: string;
  paymentExpiry?:Date;
  /** Set when venue staff checked the players in (ET-086). */
  checkedInAt?:  string | Date;
  hasReview:     boolean;
  isManual:      boolean;
  createdAt:     Date;
}

export interface Review {
  reviewId:            string;
  playerId:            string;
  playerName:          string;
  playerPhoto?:        string;
  bookingId:           string;
  venueId:             string;
  matchType:           string;
  matchDate:           string;
  isVerifiedBooking:   boolean;
  // 5 sub-ratings (from Rate Your Match screen)
  authenticityRating:  number;  // Pitch Quality
  visibilityRating:    number;  // Lighting
  hygieneRating:       number;  // Cleanliness
  facilityRating:      number;  // Parking
  serviceRating:       number;  // Staff Behavior
  overallRating:       number;  // Computed avg
  comment:             string;
  highlightPhotos:     string[];
  createdAt:           Date;
  ownerReply?:         { message: string; repliedAt: Date };
}

export interface Friendship {
  friendshipId: string;
  participants: [string, string];
  requestedBy:  string;
  status:       'pending' | 'accepted' | 'blocked';
  blockedBy?:   string;
}

export interface Notification {
  notifId:   string;
  type:      NotifType;
  title:     string;
  body:      string;
  isRead:    boolean;
  refId?:    string;
  refType?:  'booking' | 'match' | 'venue';
  createdAt: Date;
}

export type NotifType =
  | 'booking_confirmed'
  | 'booking_cancelled'
  | 'payment_expiry'
  | 'friend_request'
  | 'match_invite'
  | 'owner_approved'
  | 'review_reminder'
  | 'broadcast';

/** An accepted friend, as GET /friends returns it. Never carries an email or phone. */
export interface Friend {
  _id: string;
  friendshipId: string;
  name: string;
  profilePhoto?: string;
  city?: string;
  lastSeen?: string; // ISO date
}

/** What a stranger may see of another player, as GET /friends/lookup returns it. */
export interface FriendCandidate {
  _id: string;
  name: string;
  profilePhoto?: string;
  city?: string;
}

export type FriendRelationship = 'none' | 'friends' | 'request_sent' | 'request_received';

export interface FriendLookup {
  user: FriendCandidate;
  relationship: FriendRelationship;
  friendshipId?: string;
}

/** A pending friend request: 'received' waits for you, 'sent' waits for them. */
export interface FriendRequest {
  friendshipId: string;
  direction: 'sent' | 'received';
  user: FriendCandidate | null;
}

export interface PayoutMethod {
  _id:                string;
  type:               'bank' | 'bkash' | 'nagad' | 'upay';
  isActive:           boolean;
  isDefault:          boolean;
  verificationStatus: 'pending' | 'verified' | 'rejected';
  settlementCycle:    string;
  bankName?:          string;
  accountHolderName?: string;
  accountNumber?:     string;
  routingNumber?:     string;
  branchName?:        string;
  mfsPhone?:          string;
}

export interface Milestone {
  tier: string;
  minBookings: number;
  minPoints: number;
  badge: string;
}

export interface MilestonesResponse {
  points: number;
  totalBookings: number;
  currentTier: Milestone;
  nextTier: Milestone | null;
  tiers: Milestone[];
}

export interface Offer {
  id: string;
  title: string;
  subtitle: string;
  code: string;
  color: string;
}

export interface PayoutTransaction {
  id: string;
  _id?: string;
  reference: string;
  amount: number;
  method: string;
  destination: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  createdAt: string;
  notes?: string;
}

export interface PayoutBalanceSummary {
  availableBalance: number;
  totalSettled: number;
  totalProcessing: number;
  currency: string;
}

export type StaffPermission =
  | 'manage_profile'
  | 'manage_pitches'
  | 'request_pricing'
  | 'view_financials'
  | 'manage_reviews';

export interface PermissionOption {
  key: StaffPermission;
  label: string;
  description: string;
}

export interface StaffMember {
  id: string;
  _id?: string;
  assignmentId?: string;
  name: string;
  email: string;
  phone?: string;
  permissions: StaffPermission[];
  createdAt: string;
  joinedAt?: string;
  status?: 'invited' | 'active' | 'suspended';
}
