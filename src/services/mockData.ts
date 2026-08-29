/**
 * Mock data layer — stand-in for Firestore until the backend is wired.
 * Shapes mirror src/types/models.ts so swapping these arrays for live
 * Firestore reads is a drop-in change (see dataService.ts).
 *
 * UI-only display fields (distanceKm, nextAvailable, badge) live on the
 * Mock* extension interfaces and are computed server-side later.
 */
import type {
  User, Venue, Pitch, Slot, Booking, Review, Friendship,
  AmenityType, SlotStatus, Notification,
} from '../types/models';

// Stable remote photos (graceful fallback bg in components if offline).
const IMG = {
  turf1: 'https://images.unsplash.com/photo-1551958219-acbc608c6377?w=900&q=80',
  turf2: 'https://images.unsplash.com/photo-1459865264687-595d652de67e?w=900&q=80',
  turf3: 'https://images.unsplash.com/photo-1517927033932-b3d18e61fb3a?w=900&q=80',
  turf4: 'https://images.unsplash.com/photo-1431324155629-1a6deb1dec8d?w=900&q=80',
  turf5: 'https://images.unsplash.com/photo-1486286701208-1d58e9338013?w=900&q=80',
  indoor:'https://images.unsplash.com/photo-1577223625816-7546f13df25d?w=900&q=80',
};

// ── Current user ────────────────────────────────────────────────────────────
export const currentUser: User = {
  uid:           'user-akifur',
  phone:         '+8801712345678',
  name:          'Akifur Rahman',
  email:         'akifurrahman2006@gmail.com',
  role:          'player',
  city:          'Dhaka',
  isVerified:    true,
  isBlocked:     false,
  referralCode:  'PITCH-24JK-91',
  totalPoints:   1240,
  totalBookings: 18,
  createdAt:     new Date('2025-09-01'),
  updatedAt:     new Date('2026-05-20'),
};

// ── Venues ──────────────────────────────────────────────────────────────────
export interface MockVenue extends Venue {
  gallery:       string[];
  distanceKm:    number;
  nextAvailable: string;     // e.g. "Aug 8, 8:00 PM"
  badge?:        'popular' | 'open_now' | null;
}

const baseRatings = {
  avgAuthenticityRating: 4.8, avgVisibilityRating: 4.6,
  avgHygieneRating: 4.7, avgFacilityRating: 4.5, avgServiceRating: 4.9,
};

export const venues: MockVenue[] = [
  {
    venueId: 'v-bashundhara', ownerId: 'owner-1',
    name: 'Bashundhara Sports Complex',
    description: 'Premium 4G artificial turf in the heart of Bashundhara R/A. FIFA-approved surface, full floodlighting and dedicated parking.',
    address: 'Block C, Bashundhara R/A, Dhaka', city: 'Dhaka',
    location: { latitude: 23.8203, longitude: 90.4254 },
    coverImage: IMG.turf1, images: [IMG.turf1, IMG.turf2, IMG.turf3, IMG.indoor, IMG.turf5],
    gallery: [IMG.turf1, IMG.turf2, IMG.turf3, IMG.indoor, IMG.turf5],
    amenities: ['parking', 'washroom', 'floodlights', 'water', 'changing_room'] as AmenityType[],
    dayRate: 2000, nightRate: 2500, avgRating: 4.8, totalReviews: 124,
    ...baseRatings, status: 'active', isApproved: true, pitchCount: 3,
    occupancyRate: 0.82, distanceKm: 2.5, nextAvailable: 'Aug 8, 8:00 PM',
    badge: 'popular', createdAt: new Date('2025-10-01'),
  },
  {
    venueId: 'v-metro', ownerId: 'owner-2',
    name: 'Metro Futsal Hub',
    description: 'Indoor futsal arena with climate control. Perfect for 5-a-side games rain or shine.',
    address: 'Mirpur 12, Dhaka', city: 'Dhaka',
    location: { latitude: 23.8223, longitude: 90.3654 },
    coverImage: IMG.indoor, images: [IMG.indoor, IMG.turf2, IMG.turf4],
    gallery: [IMG.indoor, IMG.turf2, IMG.turf4],
    amenities: ['washroom', 'floodlights', 'water'] as AmenityType[],
    dayRate: 1500, nightRate: 1800, totalReviews: 86,
    ...baseRatings, avgRating: 4.5, status: 'active', isApproved: true, pitchCount: 2,
    occupancyRate: 0.7, distanceKm: 5.1, nextAvailable: 'Aug 9, 6:00 PM',
    badge: null, createdAt: new Date('2025-11-05'),
  },
  {
    venueId: 'v-kickoff', ownerId: 'owner-3',
    name: 'Kickoff Arena',
    description: 'Rooftop turf with skyline views. Two 7-a-side pitches and a lounge.',
    address: 'Uttara Sector 4, Dhaka', city: 'Dhaka',
    location: { latitude: 23.8759, longitude: 90.3795 },
    coverImage: IMG.turf4, images: [IMG.turf4, IMG.turf5, IMG.turf1],
    gallery: [IMG.turf4, IMG.turf5, IMG.turf1],
    amenities: ['parking', 'washroom', 'floodlights', 'water'] as AmenityType[],
    dayRate: 1800, nightRate: 2200, totalReviews: 53,
    ...baseRatings, avgRating: 4.2, status: 'active', isApproved: true, pitchCount: 2,
    occupancyRate: 0.64, distanceKm: 8.3, nextAvailable: 'Aug 8, 5:30 PM',
    badge: 'open_now', createdAt: new Date('2026-01-12'),
  },
  {
    venueId: 'v-playmaker', ownerId: 'owner-1',
    name: 'PlayMaker Arena',
    description: 'Brand-new indoor cage turf in Bashundhara. Great grip, bright lighting.',
    address: 'Bashundhara R/A, Dhaka', city: 'Dhaka',
    location: { latitude: 23.8150, longitude: 90.4280 },
    coverImage: IMG.indoor, images: [IMG.indoor, IMG.turf3, IMG.turf2],
    gallery: [IMG.indoor, IMG.turf3, IMG.turf2],
    amenities: ['parking', 'washroom', 'floodlights', 'water', 'changing_room'] as AmenityType[],
    dayRate: 1400, nightRate: 1500, totalReviews: 41,
    ...baseRatings, avgRating: 4.6, status: 'active', isApproved: true, pitchCount: 1,
    occupancyRate: 0.58, distanceKm: 3.0, nextAvailable: 'Aug 8, 9:00 PM',
    badge: null, createdAt: new Date('2026-03-02'),
  },
];

// Venues the current user has favourited (bookmarked).
export const favoriteVenueIds: string[] = ['v-bashundhara', 'v-kickoff'];

// ── Pitches ─────────────────────────────────────────────────────────────────
export const pitches: Pitch[] = [
  { pitchId: 'p-bashundhara-a', venueId: 'v-bashundhara', name: 'Court A', type: '5-a-side', surface: 'artificial', defaultDayRate: 2000, defaultNightRate: 2500, isActive: true },
  { pitchId: 'p-bashundhara-b', venueId: 'v-bashundhara', name: 'Court B', type: '7-a-side', surface: 'artificial', defaultDayRate: 2400, defaultNightRate: 2800, isActive: true },
  { pitchId: 'p-bashundhara-main', venueId: 'v-bashundhara', name: 'Main Stadium', type: '11-a-side', surface: 'grass', defaultDayRate: 3500, defaultNightRate: 4000, isActive: true },
];

// ── Slots (Ground Details availability grid) ──────────────────────────────────
const SLOT_TIMES: { start: string; end: string; status: SlotStatus }[] = [
  { start: '16:00', end: '17:00', status: 'booked' },
  { start: '17:00', end: '18:00', status: 'booked' },
  { start: '18:00', end: '19:00', status: 'available' },
  { start: '19:00', end: '20:00', status: 'available' },
  { start: '20:00', end: '21:00', status: 'available' },
  { start: '21:00', end: '22:00', status: 'available' },
];

export function slotsForDate(venueId: string, pitchId: string, date: string): Slot[] {
  return SLOT_TIMES.map((t) => {
    const hour = parseInt(t.start.split(':')[0], 10);
    const isNight = hour >= 18;
    return {
      slotId: `${pitchId}-${date}-${t.start}`,
      pitchId, venueId, date,
      startTime: t.start, endTime: t.end, durationMinutes: 60,
      price: isNight ? 2500 : 2000,
      isNightRate: isNight,
      status: t.status,
    };
  });
}

// ── Bookings ──────────────────────────────────────────────────────────────────
export const bookings: Booking[] = [
  {
    bookingId: 'BK-82910', playerId: 'user-akifur',
    venueId: 'v-bashundhara', pitchId: 'p-bashundhara-a', slotId: 's1',
    venueName: 'Bashundhara Arena', venueAddress: 'Block C, Bashundhara R/A, Dhaka', pitchName: 'Court A',
    date: '2026-06-14', startTime: '20:00', endTime: '21:00',
    totalAmount: 1500, platformFee: 100, ownerPayout: 1400,
    status: 'confirmed', paymentStatus: 'paid', paymentMethod: 'bkash', paymentRef: '********8392',
    hasReview: false, isManual: false, createdAt: new Date('2026-06-01'),
  },
  {
    bookingId: 'BK-82912', playerId: 'user-akifur',
    venueId: 'v-metro', pitchId: 'p-metro-a', slotId: 's2',
    venueName: 'Metro Futsal Court', venueAddress: 'Mirpur 12, Dhaka', pitchName: 'Court A',
    date: '2026-06-20', startTime: '18:00', endTime: '19:00',
    totalAmount: 1800, platformFee: 120, ownerPayout: 1680,
    status: 'confirmed', paymentStatus: 'paid', paymentMethod: 'bkash',
    hasReview: false, isManual: false, createdAt: new Date('2026-06-02'),
  },
  {
    bookingId: 'BK-81120', playerId: 'user-akifur',
    venueId: 'v-kickoff', pitchId: 'p-kickoff-a', slotId: 's3',
    venueName: 'Kickoff Arena', venueAddress: 'Uttara Sector 4, Dhaka', pitchName: 'Pitch 1',
    date: '2026-05-12', startTime: '19:00', endTime: '20:00',
    totalAmount: 2200, platformFee: 150, ownerPayout: 2050,
    status: 'completed', paymentStatus: 'paid', paymentMethod: 'bkash',
    hasReview: false, isManual: false, createdAt: new Date('2026-05-10'),
  },
  {
    bookingId: 'BK-80045', playerId: 'user-akifur',
    venueId: 'v-bashundhara', pitchId: 'p-bashundhara-b', slotId: 's4',
    venueName: 'Bashundhara Arena', venueAddress: 'Block C, Bashundhara R/A, Dhaka', pitchName: 'Court B',
    date: '2026-04-28', startTime: '21:00', endTime: '22:00',
    totalAmount: 2800, platformFee: 190, ownerPayout: 2610,
    status: 'completed', paymentStatus: 'paid', paymentMethod: 'nagad',
    hasReview: true, isManual: false, createdAt: new Date('2026-04-26'),
  },
];

// ── Reviews ────────────────────────────────────────────────────────────────────
export const reviews: Review[] = [
  {
    reviewId: 'r1', playerId: 'u2', playerName: 'Tanvir Hasan', bookingId: 'b-x', venueId: 'v-bashundhara',
    matchType: '5v5 Match', matchDate: '2026-05-30', isVerifiedBooking: true,
    authenticityRating: 5, visibilityRating: 5, hygieneRating: 4, facilityRating: 5, serviceRating: 5,
    overallRating: 4.8, comment: 'Top-tier pitch, lights were perfect for an evening game. Will book again!',
    highlightPhotos: [], createdAt: new Date('2026-05-31'),
    ownerReply: {
      message: 'Thanks for the kind words, Tanvir! See you on the pitch again soon.',
      repliedAt: new Date('2026-06-01'),
    },
  },
  {
    reviewId: 'r2', playerId: 'u3', playerName: 'Sakib Al', bookingId: 'b-y', venueId: 'v-bashundhara',
    matchType: '7v7 Match', matchDate: '2026-05-22', isVerifiedBooking: true,
    authenticityRating: 5, visibilityRating: 4, hygieneRating: 5, facilityRating: 4, serviceRating: 5,
    overallRating: 4.6, comment: 'Great surface and friendly staff. Parking filled up fast though.',
    highlightPhotos: [], createdAt: new Date('2026-05-23'),
  },
];

// ── Friends ─────────────────────────────────────────────────────────────────────
export interface MockFriend {
  uid: string; name: string; status: 'online' | 'in_game' | 'offline'; lastSeen: string;
}
export const friends: MockFriend[] = [
  { uid: 'f1', name: 'Rafiul Islam',  status: 'in_game', lastSeen: 'Playing at Kickoff Arena' },
  { uid: 'f2', name: 'Nabil Ahmed',   status: 'online',  lastSeen: 'Online' },
  { uid: 'f3', name: 'Imran Khan',    status: 'offline', lastSeen: 'Last seen 2h ago' },
  { uid: 'f4', name: 'Tahsin Rahman', status: 'online',  lastSeen: 'Online' },
  { uid: 'f5', name: 'Zayan Chowdhury', status: 'offline', lastSeen: 'Last seen yesterday' },
];

// ── Points & Milestones ──────────────────────────────────────────────────────────
// Mirrors the backend's MILESTONE_TIERS (profile.controller.ts) so mock mode matches production shape.
export interface Milestone { tier: string; minBookings: number; minPoints: number; badge: string; }
export const milestones: Milestone[] = [
  { tier: 'Bronze',   minBookings: 0,  minPoints: 0,    badge: '🥉' },
  { tier: 'Silver',   minBookings: 5,  minPoints: 100,  badge: '🥈' },
  { tier: 'Gold',     minBookings: 15, minPoints: 300,  badge: '🥇' },
  { tier: 'Platinum', minBookings: 30, minPoints: 600,  badge: '💎' },
  { tier: 'Legend',   minBookings: 50, minPoints: 1000, badge: '🏆' },
];

// ── Offers ────────────────────────────────────────────────────────────────────────
export interface Offer {
  id: string;
  title: string;
  subtitle: string;
  code: string;
  color: string;
  image?: string;   // banner background photo
  brand?: string;   // sponsoring brand for partner deals
}
export const offers: Offer[] = [
  { id: 'o1', title: '20% OFF Weekend Games', subtitle: 'Valid Fri–Sun, max BDT 300', code: 'WEEKEND20', color: '#1A6B3A', image: IMG.turf1 },
  { id: 'o2', title: '10% Cashback with bKash', subtitle: 'Pay via bKash, up to BDT 150', code: 'BKASH10', color: '#E2136E', brand: 'bKash', image: IMG.turf4 },
  { id: 'o3', title: 'Refer & Earn BDT 20',   subtitle: 'For you and your friend',    code: 'PITCH-24JK-91', color: '#DD6B20' },
  { id: 'o4', title: 'Free Energy Drinks',    subtitle: 'On 2-hour bookings, while stocks last', code: 'POWERPLAY', color: '#3182CE', brand: 'PowerAde', image: IMG.indoor },
  { id: 'o5', title: 'First Booking Free Slot',subtitle: 'New players only',           code: 'FIRSTKICK',  color: '#0D3B20', image: IMG.turf3 },
];

// ── Owner dashboard ───────────────────────────────────────────────────────────────────
export const ownerStats = {
  weekRevenue: 84500, weekBookings: 42, occupancy: 0.78, activePitches: 3,
  todayRevenue: 12800, todayBookings: 7,
  recent: [
    { id: 'BK-90011', player: 'Rafiul Islam', pitch: 'Court A', time: '8:00 PM', amount: 2500 },
    { id: 'BK-90012', player: 'Nabil Ahmed',  pitch: 'Court B', time: '9:00 PM', amount: 2800 },
    { id: 'BK-90013', player: 'Imran Khan',   pitch: 'Court A', time: '6:00 PM', amount: 2000 },
  ],
};

// ── Notifications ─────────────────────────────────────────────────────────────────────────
export interface MockNotification extends Notification {
  timeLabel: string;   // display-only relative time (computed server-side later)
}
export const notifications: MockNotification[] = [
  {
    notifId: 'n1', type: 'booking_confirmed', title: 'Booking Confirmed',
    body: 'Your booking at Bashundhara Sports Complex for Fri, 12 Oct · 8:00 PM is confirmed.',
    isRead: false, refId: 'BK-82910', refType: 'booking',
    createdAt: new Date('2026-06-14T09:02:00'), timeLabel: '20m ago',
  },
  {
    notifId: 'n2', type: 'match_invite', title: 'Match Invite',
    body: 'Rafiul Islam invited you to a 5v5 game at Kickoff Arena tonight.',
    isRead: false, refId: 'm1', refType: 'match',
    createdAt: new Date('2026-06-14T08:15:00'), timeLabel: '1h ago',
  },
  {
    notifId: 'n3', type: 'payment_expiry', title: 'Payment Pending',
    body: 'Complete payment for booking #BK-82915 within 15 minutes to keep your slot.',
    isRead: false, refType: 'booking',
    createdAt: new Date('2026-06-14T07:30:00'), timeLabel: '2h ago',
  },
  {
    notifId: 'n4', type: 'friend_request', title: 'New Friend Request',
    body: 'Nabil Ahmed sent you a friend request.',
    isRead: true, createdAt: new Date('2026-06-13T19:00:00'), timeLabel: 'Yesterday',
  },
  {
    notifId: 'n5', type: 'review_reminder', title: 'Rate Your Match',
    body: 'How was your game at Metro Futsal Hub? Share a quick review.',
    isRead: true, refId: 'BK-81120', refType: 'booking',
    createdAt: new Date('2026-06-12T21:00:00'), timeLabel: '2 days ago',
  },
  {
    notifId: 'n6', type: 'owner_approved', title: "You're now an Owner!",
    body: 'Your venue PlayMaker Arena has been approved and is live on the marketplace.',
    isRead: true, refId: 'v-playmaker', refType: 'venue',
    createdAt: new Date('2026-06-11T12:00:00'), timeLabel: '3 days ago',
  },
];

export const ownerNotifications: MockNotification[] = [
  {
    notifId: 'on1', type: 'booking_confirmed', title: 'New Booking — Court A',
    body: 'Rafiul Islam booked Court A for Fri, 20 Jun · 8:00 PM (BDT 2,500, bKash).',
    isRead: false, refId: 'BK-90011', refType: 'booking',
    createdAt: new Date('2026-06-14T09:10:00'), timeLabel: '15m ago',
  },
  {
    notifId: 'on2', type: 'payment_expiry', title: 'Payment Pending',
    body: 'Booking #BK-90012 (Court B, 9:00 PM) is awaiting bKash payment from Nabil Ahmed.',
    isRead: false, refId: 'BK-90012', refType: 'booking',
    createdAt: new Date('2026-06-14T08:40:00'), timeLabel: '45m ago',
  },
  {
    notifId: 'on3', type: 'booking_cancelled', title: 'Booking Cancelled',
    body: 'Imran Khan cancelled Court B for Sat, 21 Jun · 7:00 PM. The slot is open again.',
    isRead: false, refType: 'booking',
    createdAt: new Date('2026-06-14T07:00:00'), timeLabel: '2h ago',
  },
  {
    notifId: 'on4', type: 'review_reminder', title: 'New Review Received',
    body: 'Rafiul Islam rated PlayMaker Arena 4.8 — "Great turf, smooth booking."',
    isRead: true, refId: 'v-playmaker', refType: 'venue',
    createdAt: new Date('2026-06-13T20:00:00'), timeLabel: 'Yesterday',
  },
  {
    notifId: 'on5', type: 'owner_approved', title: 'Payout Processed',
    body: 'Your weekly payout of BDT 42,300 has been sent to your bKash merchant account.',
    isRead: true,
    createdAt: new Date('2026-06-12T10:00:00'), timeLabel: '2 days ago',
  },
];

// ── Friendships (raw schema sample, for reference) ────────────────────────────────────────
export const friendships: Friendship[] = [
  { friendshipId: 'f1_user-akifur', participants: ['f1', 'user-akifur'], requestedBy: 'f1', status: 'accepted' },
];
/**
 * Mock data layer — stand-in for Firestore until the backend is wired.
 * Shapes mirror src/types/models.ts so swapping these arrays for live
 * Firestore reads is a drop-in change (see dataService.ts).
 *
 * UI-only display fields (distanceKm, nextAvailable, badge) live on the
 * Mock* extension interfaces and are computed server-side later.
 */
import type {
  User, Venue, Pitch, Slot, Booking, Review, Friendship,
  AmenityType, SlotStatus, Notification,
} from '../types/models';

// Stable remote photos (graceful fallback bg in components if offline).
const IMG = {
  turf1: 'https://images.unsplash.com/photo-1551958219-acbc608c6377?w=900&q=80',
  turf2: 'https://images.unsplash.com/photo-1459865264687-595d652de67e?w=900&q=80',
  turf3: 'https://images.unsplash.com/photo-1517927033932-b3d18e61fb3a?w=900&q=80',
  turf4: 'https://images.unsplash.com/photo-1431324155629-1a6deb1dec8d?w=900&q=80',
  turf5: 'https://images.unsplash.com/photo-1486286701208-1d58e9338013?w=900&q=80',
  indoor:'https://images.unsplash.com/photo-1577223625816-7546f13df25d?w=900&q=80',
};

// ── Current user ────────────────────────────────────────────────────────────
export const currentUser: User = {
  uid:           'user-akifur',
  phone:         '+8801712345678',
  name:          'Akifur Rahman',
  email:         'akifurrahman2006@gmail.com',
  role:          'player',
  city:          'Dhaka',
  isVerified:    true,
  isBlocked:     false,
  referralCode:  'PITCH-24JK-91',
  totalPoints:   1240,
  totalBookings: 18,
  createdAt:     new Date('2025-09-01'),
  updatedAt:     new Date('2026-05-20'),
};

// ── Venues ──────────────────────────────────────────────────────────────────
export interface MockVenue extends Venue {
  gallery:       string[];
  distanceKm:    number;
  nextAvailable: string;     // e.g. "Today, 8:00 PM"
  badge?:        'popular' | 'open_now' | null;
}

const baseRatings = {
  avgAuthenticityRating: 4.8, avgVisibilityRating: 4.6,
  avgHygieneRating: 4.7, avgFacilityRating: 4.5, avgServiceRating: 4.9,
};

export const venues: MockVenue[] = [
  {
    venueId: 'v-bashundhara', ownerId: 'owner-1',
    name: 'Bashundhara Sports Complex',
    description: 'Premium 4G artificial turf in the heart of Bashundhara R/A. FIFA-approved surface, full floodlighting and dedicated parking.',
    address: 'Block C, Bashundhara R/A, Dhaka', city: 'Dhaka',
    location: { latitude: 23.8203, longitude: 90.4254 },
    coverImage: IMG.turf1, images: [IMG.turf1, IMG.turf2, IMG.turf3, IMG.indoor, IMG.turf5],
    gallery: [IMG.turf1, IMG.turf2, IMG.turf3, IMG.indoor, IMG.turf5],
    amenities: ['parking', 'washroom', 'floodlights', 'water', 'changing_room'] as AmenityType[],
    dayRate: 2000, nightRate: 2500, avgRating: 4.8, totalReviews: 124,
    ...baseRatings, status: 'active', isApproved: true, pitchCount: 3,
    occupancyRate: 0.82, distanceKm: 2.5, nextAvailable: 'Today, 8:00 PM',
    badge: 'popular', createdAt: new Date('2025-10-01'),
  },
  {
    venueId: 'v-metro', ownerId: 'owner-2',
    name: 'Metro Futsal Hub',
    description: 'Indoor futsal arena with climate control. Perfect for 5-a-side games rain or shine.',
    address: 'Mirpur 12, Dhaka', city: 'Dhaka',
    location: { latitude: 23.8223, longitude: 90.3654 },
    coverImage: IMG.indoor, images: [IMG.indoor, IMG.turf2, IMG.turf4],
    gallery: [IMG.indoor, IMG.turf2, IMG.turf4],
    amenities: ['washroom', 'floodlights', 'water'] as AmenityType[],
    dayRate: 1500, nightRate: 1800, totalReviews: 86,
    ...baseRatings, avgRating: 4.5, status: 'active', isApproved: true, pitchCount: 2,
    occupancyRate: 0.7, distanceKm: 5.1, nextAvailable: 'Tomorrow, 6:00 PM',
    badge: null, createdAt: new Date('2025-11-05'),
  },
  {
    venueId: 'v-kickoff', ownerId: 'owner-3',
    name: 'Kickoff Arena',
    description: 'Rooftop turf with skyline views. Two 7-a-side pitches and a lounge.',
    address: 'Uttara Sector 4, Dhaka', city: 'Dhaka',
    location: { latitude: 23.8759, longitude: 90.3795 },
    coverImage: IMG.turf4, images: [IMG.turf4, IMG.turf5, IMG.turf1],
    gallery: [IMG.turf4, IMG.turf5, IMG.turf1],
    amenities: ['parking', 'washroom', 'floodlights', 'water'] as AmenityType[],
    dayRate: 1800, nightRate: 2200, totalReviews: 53,
    ...baseRatings, avgRating: 4.2, status: 'active', isApproved: true, pitchCount: 2,
    occupancyRate: 0.64, distanceKm: 8.3, nextAvailable: 'Today, 5:30 PM',
    badge: 'open_now', createdAt: new Date('2026-01-12'),
  },
  {
    venueId: 'v-playmaker', ownerId: 'owner-1',
    name: 'PlayMaker Arena',
    description: 'Brand-new indoor cage turf in Bashundhara. Great grip, bright lighting.',
    address: 'Bashundhara R/A, Dhaka', city: 'Dhaka',
    location: { latitude: 23.8150, longitude: 90.4280 },
    coverImage: IMG.indoor, images: [IMG.indoor, IMG.turf3, IMG.turf2],
    gallery: [IMG.indoor, IMG.turf3, IMG.turf2],
    amenities: ['parking', 'washroom', 'floodlights', 'water', 'changing_room'] as AmenityType[],
    dayRate: 1400, nightRate: 1500, totalReviews: 41,
    ...baseRatings, avgRating: 4.6, status: 'active', isApproved: true, pitchCount: 1,
    occupancyRate: 0.58, distanceKm: 3.0, nextAvailable: 'Today, 9:00 PM',
    badge: null, createdAt: new Date('2026-03-02'),
  },
];

// Venues the current user has favourited (bookmarked).
export const favoriteVenueIds: string[] = ['v-bashundhara', 'v-kickoff'];

// ── Pitches ─────────────────────────────────────────────────────────────────
export const pitches: Pitch[] = [
  { pitchId: 'p-bashundhara-a', venueId: 'v-bashundhara', name: 'Court A', type: '5-a-side', surface: 'artificial', defaultDayRate: 2000, defaultNightRate: 2500, isActive: true },
  { pitchId: 'p-bashundhara-b', venueId: 'v-bashundhara', name: 'Court B', type: '7-a-side', surface: 'artificial', defaultDayRate: 2400, defaultNightRate: 2800, isActive: true },
  { pitchId: 'p-bashundhara-main', venueId: 'v-bashundhara', name: 'Main Stadium', type: '11-a-side', surface: 'grass', defaultDayRate: 3500, defaultNightRate: 4000, isActive: true },
];

// ── Slots (Ground Details availability grid) ──────────────────────────────────
const SLOT_TIMES: { start: string; end: string; status: SlotStatus }[] = [
  { start: '16:00', end: '17:00', status: 'booked' },
  { start: '17:00', end: '18:00', status: 'booked' },
  { start: '18:00', end: '19:00', status: 'available' },
  { start: '19:00', end: '20:00', status: 'available' },
  { start: '20:00', end: '21:00', status: 'available' },
  { start: '21:00', end: '22:00', status: 'available' },
];

export function slotsForDate(venueId: string, pitchId: string, date: string): Slot[] {
  return SLOT_TIMES.map((t) => {
    const hour = parseInt(t.start.split(':')[0], 10);
    const isNight = hour >= 18;
    return {
      slotId: `${pitchId}-${date}-${t.start}`,
      pitchId, venueId, date,
      startTime: t.start, endTime: t.end, durationMinutes: 60,
      price: isNight ? 2500 : 2000,
      isNightRate: isNight,
      status: t.status,
    };
  });
}

// ── Bookings ──────────────────────────────────────────────────────────────────
export const bookings: Booking[] = [
  {
    bookingId: 'BK-82910', playerId: 'user-akifur',
    venueId: 'v-bashundhara', pitchId: 'p-bashundhara-a', slotId: 's1',
    venueName: 'Bashundhara Arena', venueAddress: 'Block C, Bashundhara R/A, Dhaka', pitchName: 'Court A',
    date: '2026-06-14', startTime: '20:00', endTime: '21:00',
    totalAmount: 1500, platformFee: 100, ownerPayout: 1400,
    status: 'confirmed', paymentStatus: 'paid', paymentMethod: 'bkash', paymentRef: '********8392',
    hasReview: false, isManual: false, createdAt: new Date('2026-06-01'),
  },
  {
    bookingId: 'BK-82912', playerId: 'user-akifur',
    venueId: 'v-metro', pitchId: 'p-metro-a', slotId: 's2',
    venueName: 'Metro Futsal Court', venueAddress: 'Mirpur 12, Dhaka', pitchName: 'Court A',
    date: '2026-06-20', startTime: '18:00', endTime: '19:00',
    totalAmount: 1800, platformFee: 120, ownerPayout: 1680,
    status: 'confirmed', paymentStatus: 'paid', paymentMethod: 'bkash',
    hasReview: false, isManual: false, createdAt: new Date('2026-06-02'),
  },
  {
    bookingId: 'BK-81120', playerId: 'user-akifur',
    venueId: 'v-kickoff', pitchId: 'p-kickoff-a', slotId: 's3',
    venueName: 'Kickoff Arena', venueAddress: 'Uttara Sector 4, Dhaka', pitchName: 'Pitch 1',
    date: '2026-05-12', startTime: '19:00', endTime: '20:00',
    totalAmount: 2200, platformFee: 150, ownerPayout: 2050,
    status: 'completed', paymentStatus: 'paid', paymentMethod: 'bkash',
    hasReview: false, isManual: false, createdAt: new Date('2026-05-10'),
  },
  {
    bookingId: 'BK-80045', playerId: 'user-akifur',
    venueId: 'v-bashundhara', pitchId: 'p-bashundhara-b', slotId: 's4',
    venueName: 'Bashundhara Arena', venueAddress: 'Block C, Bashundhara R/A, Dhaka', pitchName: 'Court B',
    date: '2026-04-28', startTime: '21:00', endTime: '22:00',
    totalAmount: 2800, platformFee: 190, ownerPayout: 2610,
    status: 'completed', paymentStatus: 'paid', paymentMethod: 'nagad',
    hasReview: true, isManual: false, createdAt: new Date('2026-04-26'),
  },
];

// ── Reviews ────────────────────────────────────────────────────────────────────
export const reviews: Review[] = [
  {
    reviewId: 'r1', playerId: 'u2', playerName: 'Tanvir Hasan', bookingId: 'b-x', venueId: 'v-bashundhara',
    matchType: '5v5 Match', matchDate: '2026-05-30', isVerifiedBooking: true,
    authenticityRating: 5, visibilityRating: 5, hygieneRating: 4, facilityRating: 5, serviceRating: 5,
    overallRating: 4.8, comment: 'Top-tier pitch, lights were perfect for an evening game. Will book again!',
    highlightPhotos: [], createdAt: new Date('2026-05-31'),
    ownerReply: {
      message: 'Thanks for the kind words, Tanvir! See you on the pitch again soon.',
      repliedAt: new Date('2026-06-01'),
    },
  },
  {
    reviewId: 'r2', playerId: 'u3', playerName: 'Sakib Al', bookingId: 'b-y', venueId: 'v-bashundhara',
    matchType: '7v7 Match', matchDate: '2026-05-22', isVerifiedBooking: true,
    authenticityRating: 5, visibilityRating: 4, hygieneRating: 5, facilityRating: 4, serviceRating: 5,
    overallRating: 4.6, comment: 'Great surface and friendly staff. Parking filled up fast though.',
    highlightPhotos: [], createdAt: new Date('2026-05-23'),
  },
];

// ── Friends ─────────────────────────────────────────────────────────────────────
export interface MockFriend {
  uid: string; name: string; status: 'online' | 'in_game' | 'offline'; lastSeen: string;
}
export const friends: MockFriend[] = [
  { uid: 'f1', name: 'Rafiul Islam',  status: 'in_game', lastSeen: 'Playing at Kickoff Arena' },
  { uid: 'f2', name: 'Nabil Ahmed',   status: 'online',  lastSeen: 'Online' },
  { uid: 'f3', name: 'Imran Khan',    status: 'offline', lastSeen: 'Last seen 2h ago' },
  { uid: 'f4', name: 'Tahsin Rahman', status: 'online',  lastSeen: 'Online' },
  { uid: 'f5', name: 'Zayan Chowdhury', status: 'offline', lastSeen: 'Last seen yesterday' },
];

// ── Points & Milestones ──────────────────────────────────────────────────────────
// Mirrors the backend's MILESTONE_TIERS (profile.controller.ts) so mock mode matches production shape.
export interface Milestone { tier: string; minBookings: number; minPoints: number; badge: string; }
export const milestones: Milestone[] = [
  { tier: 'Bronze',   minBookings: 0,  minPoints: 0,    badge: '🥉' },
  { tier: 'Silver',   minBookings: 5,  minPoints: 100,  badge: '🥈' },
  { tier: 'Gold',     minBookings: 15, minPoints: 300,  badge: '🥇' },
  { tier: 'Platinum', minBookings: 30, minPoints: 600,  badge: '💎' },
  { tier: 'Legend',   minBookings: 50, minPoints: 1000, badge: '🏆' },
];

// ── Offers ────────────────────────────────────────────────────────────────────────
export interface Offer {
  id: string;
  title: string;
  subtitle: string;
  code: string;
  color: string;
  image?: string;   // banner background photo
  brand?: string;   // sponsoring brand for partner deals
}
export const offers: Offer[] = [
  { id: 'o1', title: '20% OFF Weekend Games', subtitle: 'Valid Fri–Sun, max BDT 300', code: 'WEEKEND20', color: '#1A6B3A', image: IMG.turf1 },
  { id: 'o2', title: '10% Cashback with bKash', subtitle: 'Pay via bKash, up to BDT 150', code: 'BKASH10', color: '#E2136E', brand: 'bKash', image: IMG.turf4 },
  { id: 'o3', title: 'Refer & Earn BDT 20',   subtitle: 'For you and your friend',    code: 'PITCH-24JK-91', color: '#DD6B20' },
  { id: 'o4', title: 'Free Energy Drinks',    subtitle: 'On 2-hour bookings, while stocks last', code: 'POWERPLAY', color: '#3182CE', brand: 'PowerAde', image: IMG.indoor },
  { id: 'o5', title: 'First Booking Free Slot',subtitle: 'New players only',           code: 'FIRSTKICK',  color: '#0D3B20', image: IMG.turf3 },
];

// ── Owner dashboard ───────────────────────────────────────────────────────────────────
export const ownerStats = {
  weekRevenue: 84500, weekBookings: 42, occupancy: 0.78, activePitches: 3,
  todayRevenue: 12800, todayBookings: 7,
  recent: [
    { id: 'BK-90011', player: 'Rafiul Islam', pitch: 'Court A', time: '8:00 PM', amount: 2500 },
    { id: 'BK-90012', player: 'Nabil Ahmed',  pitch: 'Court B', time: '9:00 PM', amount: 2800 },
    { id: 'BK-90013', player: 'Imran Khan',   pitch: 'Court A', time: '6:00 PM', amount: 2000 },
  ],
};

// ── Notifications ─────────────────────────────────────────────────────────────────────────
export interface MockNotification extends Notification {
  timeLabel: string;   // display-only relative time (computed server-side later)
}
export const notifications: MockNotification[] = [
  {
    notifId: 'n1', type: 'booking_confirmed', title: 'Booking Confirmed',
    body: 'Your booking at Bashundhara Sports Complex for Fri, 12 Oct · 8:00 PM is confirmed.',
    isRead: false, refId: 'BK-82910', refType: 'booking',
    createdAt: new Date('2026-06-14T09:02:00'), timeLabel: '20m ago',
  },
  {
    notifId: 'n2', type: 'match_invite', title: 'Match Invite',
    body: 'Rafiul Islam invited you to a 5v5 game at Kickoff Arena tonight.',
    isRead: false, refId: 'm1', refType: 'match',
    createdAt: new Date('2026-06-14T08:15:00'), timeLabel: '1h ago',
  },
  {
    notifId: 'n3', type: 'payment_expiry', title: 'Payment Pending',
    body: 'Complete payment for booking #BK-82915 within 15 minutes to keep your slot.',
    isRead: false, refType: 'booking',
    createdAt: new Date('2026-06-14T07:30:00'), timeLabel: '2h ago',
  },
  {
    notifId: 'n4', type: 'friend_request', title: 'New Friend Request',
    body: 'Nabil Ahmed sent you a friend request.',
    isRead: true, createdAt: new Date('2026-06-13T19:00:00'), timeLabel: 'Yesterday',
  },
  {
    notifId: 'n5', type: 'review_reminder', title: 'Rate Your Match',
    body: 'How was your game at Metro Futsal Hub? Share a quick review.',
    isRead: true, refId: 'BK-81120', refType: 'booking',
    createdAt: new Date('2026-06-12T21:00:00'), timeLabel: '2 days ago',
  },
  {
    notifId: 'n6', type: 'owner_approved', title: "You're now an Owner!",
    body: 'Your venue PlayMaker Arena has been approved and is live on the marketplace.',
    isRead: true, refId: 'v-playmaker', refType: 'venue',
    createdAt: new Date('2026-06-11T12:00:00'), timeLabel: '3 days ago',
  },
];

export const ownerNotifications: MockNotification[] = [
  {
    notifId: 'on1', type: 'booking_confirmed', title: 'New Booking — Court A',
    body: 'Rafiul Islam booked Court A for Fri, 20 Jun · 8:00 PM (BDT 2,500, bKash).',
    isRead: false, refId: 'BK-90011', refType: 'booking',
    createdAt: new Date('2026-06-14T09:10:00'), timeLabel: '15m ago',
  },
  {
    notifId: 'on2', type: 'payment_expiry', title: 'Payment Pending',
    body: 'Booking #BK-90012 (Court B, 9:00 PM) is awaiting bKash payment from Nabil Ahmed.',
    isRead: false, refId: 'BK-90012', refType: 'booking',
    createdAt: new Date('2026-06-14T08:40:00'), timeLabel: '45m ago',
  },
  {
    notifId: 'on3', type: 'booking_cancelled', title: 'Booking Cancelled',
    body: 'Imran Khan cancelled Court B for Sat, 21 Jun · 7:00 PM. The slot is open again.',
    isRead: false, refType: 'booking',
    createdAt: new Date('2026-06-14T07:00:00'), timeLabel: '2h ago',
  },
  {
    notifId: 'on4', type: 'review_reminder', title: 'New Review Received',
    body: 'Rafiul Islam rated PlayMaker Arena 4.8 — "Great turf, smooth booking."',
    isRead: true, refId: 'v-playmaker', refType: 'venue',
    createdAt: new Date('2026-06-13T20:00:00'), timeLabel: 'Yesterday',
  },
  {
    notifId: 'on5', type: 'owner_approved', title: 'Payout Processed',
    body: 'Your weekly payout of BDT 42,300 has been sent to your bKash merchant account.',
    isRead: true,
    createdAt: new Date('2026-06-12T10:00:00'), timeLabel: '2 days ago',
  },
];

// ── Friendships (raw schema sample, for reference) ────────────────────────────────────────
export const friendships: Friendship[] = [
  { friendshipId: 'f1_user-akifur', participants: ['f1', 'user-akifur'], requestedBy: 'f1', status: 'accepted' },
];
