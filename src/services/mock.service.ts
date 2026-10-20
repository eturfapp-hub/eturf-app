/**
 * Static in-memory implementation of DataService, backed by mockData.ts.
 * Active when EXPO_PUBLIC_MOCK_MODE=true — see src/config.ts.
 * Method signatures and return shapes mirror the real API service.
 */
import {
  venues,
  pitches,
  slotsForDate,
  bookings,
  reviews,
  friends,
  milestones,
  offers,
  notifications,
  ownerNotifications,
  favoriteVenueIds,
  ownerStats,
  currentUser,
} from './mockData';

const delay = <T>(data: T, ms = 200): Promise<T> =>
  new Promise((resolve) => setTimeout(() => resolve(data), ms));

let favorites = [...favoriteVenueIds];

function pitchesForVenue(venueId: string) {
  const vp = pitches.filter((p) => p.venueId === venueId);
  if (vp.length > 0) return vp;
  return [{
    pitchId: `${venueId}-a`, venueId, name: 'Court A',
    type: '5-a-side' as const, surface: 'artificial' as const,
    defaultDayRate: 2000, defaultNightRate: 2500, isActive: true,
  }];
}

export const MockDataService = {
  // ─── Profile ────────────────────────────────────────────────────────────────
  getCurrentUser: () => delay(currentUser),
  updateProfile: (data: { name?: string; email?: string; city?: string }) =>
    delay({ ...currentUser, ...data }),
  uploadAvatar: (localUri: string) => delay({ ...currentUser, avatar: { url: localUri, publicId: '' } }),

  // ─── Venues ─────────────────────────────────────────────────────────────────
  getVenues: (params?: { city?: string; minRating?: number; sort?: string; format?: string; date?: string; time?: string; lat?: number; lng?: number }) =>
    delay(
      params?.format
        ? venues.filter((v) => pitchesForVenue(v.venueId).some((p) => p.type === params.format))
        : venues,
    ),
  getVenue: (venueId: string) => {
    const venue = venues.find((v) => v.venueId === venueId) ?? venues[0];
    return delay({
      venue,
      pitches: pitchesForVenue(venue.venueId),
      reviews: reviews.filter((r) => r.venueId === venue.venueId),
    });
  },
  getSlots: (venueId: string, pitchId: string, date: string) =>
    delay(slotsForDate(venueId, pitchId, date)),
  getReviews: (venueId: string, page = 1, limit = 10) => {
    const all = reviews.filter((r) => r.venueId === venueId);
    return delay(all.slice((page - 1) * limit, page * limit));
  },

  // ─── Bookings ────────────────────────────────────────────────────────────────
  getBookings: (status?: 'upcoming' | 'past') => {
    if (status === 'upcoming') {
      return delay(bookings.filter((b) => b.status === 'confirmed' || b.status === 'pending_payment'));
    }
    if (status === 'past') {
      return delay(bookings.filter((b) => b.status === 'completed' || b.status === 'cancelled'));
    }
    return delay(bookings);
  },
  getUpcomingBookings: () => MockDataService.getBookings('upcoming'),
  getPastBookings: () => MockDataService.getBookings('past'),
  createBooking: (slotId: string, paymentMethod: string) =>
    delay({ ...bookings[0], slotId, paymentMethod, status: 'pending_payment' as const }),
  payBooking: (bookingId: string, _paymentRef?: string) =>
    delay({ ...(bookings.find((b) => b.bookingId === bookingId) ?? bookings[0]), status: 'confirmed' as const }),
  cancelBooking: (bookingId: string, _reason?: string) =>
    delay({ ...(bookings.find((b) => b.bookingId === bookingId) ?? bookings[0]), status: 'cancelled' as const }),

  // ─── Profile extras ──────────────────────────────────────────────────────────
  getFavorites: () => delay(venues.filter((v) => favorites.includes(v.venueId))),
  addFavorite: (venueId: string) => {
    if (!favorites.includes(venueId)) favorites.push(venueId);
    return delay(undefined);
  },
  removeFavorite: (venueId: string) => {
    favorites = favorites.filter((id) => id !== venueId);
    return delay(undefined);
  },
  getMilestones: () => {
    const points = currentUser.totalPoints;
    const totalBookings = currentUser.totalBookings;
    const reversed = [...milestones].reverse();
    const currentTier = reversed.find((t) => totalBookings >= t.minBookings && points >= t.minPoints) ?? milestones[0];
    const nextTier = milestones[milestones.indexOf(currentTier) + 1] ?? null;
    return delay({ points, totalBookings, currentTier, nextTier, tiers: milestones });
  },
  getOffers: () => delay(offers),
  getReferral: () => delay({ referralCode: currentUser.referralCode, totalReferrals: 3, rewardedReferrals: 3, pendingReferrals: 0 }),
  getNotifications: () => delay(notifications),
  getUnreadCount: () => delay(notifications.filter((n) => !n.isRead).length),
  markNotificationsRead: () => delay(undefined),

  // ─── Friends ─────────────────────────────────────────────────────────────────
  getFriends: () => delay(friends),
  sendFriendRequest: (_userId: string) => delay(undefined),
  acceptFriendRequest: (_friendshipId: string) => delay(undefined),
  removeFriend: (_friendshipId: string) => delay(undefined),

  // ─── Reviews ─────────────────────────────────────────────────────────────────
  submitReview: (data: {
    bookingId: string;
    authenticityRating: number;
    visibilityRating: number;
    hygieneRating: number;
    facilityRating: number;
    serviceRating: number;
    comment: string;
  }) => delay({ ...reviews[0], ...data }),

  // ─── Owner — Dashboard ────────────────────────────────────────────────────────
  getOwnerNotifications: () => delay(ownerNotifications),
  markOwnerNotificationsRead: () => delay(undefined),
  getOwnerStats: () => delay(ownerStats),
  getOwnerRecentBookings: () => delay(ownerStats.recent),

  // ─── Owner — Grounds / Pitches ────────────────────────────────────────────────
  getOwnerVenues: () => delay(venues),
  createVenue: (_data: object) => delay({ ...venues[0], _id: venues[0].venueId }),
  updateVenue: (_venueId: string, _data: object) => delay(venues[0]),
  uploadVenuePhotos: (_venueId: string, _localUris: string[]) => delay(venues[0]),
  createPitch: (_venueId: string, _data: object) => delay(pitches[0]),
  updatePitch: (_venueId: string, _pitchId: string, _data: object) => delay(pitches[0]),
  deletePitch: (_venueId: string, _pitchId: string) => delay(undefined),

  // ─── Owner — Slots ────────────────────────────────────────────────────────────
  getOwnerSlots: (venueId: string, date: string, _pitchId?: string) =>
    delay(slotsForDate(venueId, `${venueId}-a`, date)),
  createSlot: (_data: object) => delay(null),
  createBulkSlots: (_data: object) => delay({ created: 0 }),
  updateSlot: (_slotId: string, _data: { price?: number; status?: string }) => delay(null),
  deleteSlot: (_slotId: string) => delay(undefined),

  // ─── Owner — Bookings ─────────────────────────────────────────────────────────
  createManualBooking: (_data: object) => delay(bookings[0]),
  getOwnerBookings: (_params?: { status?: string; search?: string; page?: number; limit?: number }) => delay(bookings),
  getBookingReceipt: (_bookingId: string) => delay(bookings[0]),
  notifyPlayer: (_bookingId: string, _data?: { title?: string; message?: string }) => delay(undefined),

  // ─── Owner — Reviews ──────────────────────────────────────────────────────────
  replyToReview: (_venueId: string, reviewId: string, comment: string) => {
    const review = reviews.find((r) => r.reviewId === reviewId);
    if (review) review.ownerReply = { message: comment, repliedAt: new Date() };
    return delay(review);
  },

  // ─── Owner — Reports ──────────────────────────────────────────────────────────
  getReportSummary: (_period: 'week' | 'month') =>
    delay({ revenue: ownerStats.weekRevenue, bookings: ownerStats.weekBookings, trendPct: 12 }),
  getWeeklyChart: () =>
    delay([12, 18, 9, 22, 30, 42, 38].map((v, i) => ({ day: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i], value: v }))),
  getTopGrounds: () =>
    delay(venues.slice(0, 3).map((v) => ({ venueId: v.venueId, name: v.name, bookings: 42, revenue: 84500 }))),
  getTransactions: (_page = 1) =>
    delay({ transactions: ownerStats.recent, total: ownerStats.recent.length }),

  // ─── Owner — Payouts ──────────────────────────────────────────────────────────
  getPayoutMethods: () => delay([]),
  addBankAccount: (_data: object) => delay(null),
  updateBankAccount: (_id: string, _data: object) => delay(null),
  deleteBankAccount: (_id: string) => delay(undefined),
  addMfsGateway: (_data: object) => delay(null),
  updateMfsGateway: (_id: string, _data: object) => delay(null),
  deleteMfsGateway: (_id: string) => delay(undefined),
  setDefaultPayoutMethod: (_id: string) => delay(null),
  getPayoutSchedule: () => delay({ cycle: 'Weekly', description: 'Every Sunday at 11:59 PM', minimumAmount: 500, etaDays: '1-3 business days' }),

  // ─── Owner — Security ─────────────────────────────────────────────────────────
  getSecuritySettings: () => delay({ twoFaEnabled: false, biometricEnabled: true }),
  toggle2FA: (_enabled: boolean) => delay(undefined),
  toggleBiometric: (_enabled: boolean) => delay(undefined),
  getDevices: () => delay([]),
  revokeDevice: (_deviceId: string) => delay(undefined),
  revokeAllDevices: () => delay(undefined),

  // ─── Owner — Onboarding ───────────────────────────────────────────────────────
  getMyApplication: () => delay({ application: null }),
  submitIdentity: (_nidName: string, _nidNumber: string, _photoUris: string[]) => delay(null),
  submitGround: (_data: object) => delay(null),
  submitBusinessDetails: (_data: object) => delay(null),
  uploadTaxDocuments: (_docUris: string[]) => delay({ application: { taxDocuments: [] as string[] } }),
};
