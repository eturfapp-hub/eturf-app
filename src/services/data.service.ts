import api, { UPLOAD_TIMEOUT_MS } from './api';
import { photoPart, type PickedPhoto } from '../utils/photoUpload';
import { MOCK_MODE, LAUNCH_CITY } from '../config';
import { MockDataService } from './mock.service';
import type {
  Venue,
  Pitch,
  Slot,
  Review,
  Booking,
  PayoutTransaction,
  PayoutBalanceSummary,
  StaffPermission,
  PermissionOption,
  StaffMember,
} from '../types/models';
import type { Offer } from './mockData';

/** "2026-08-10" + "20:00" → "Aug 10, 8:00 PM". */
function formatNextAvailable(date: string, startTime: string): string {
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute] = startTime.split(':').map(Number);
  const d = new Date(year, month - 1, day, hour, minute);
  const monthDay = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
  return `${monthDay}, ${time}`;
}

/** Maps a backend Mongo venue document (GeoJSON location, `_id`) to the shape the app expects. */
function mapBackendVenue(v: any): Venue {
  const [longitude, latitude] = v.location?.coordinates ?? [0, 0];
  return {
    ...v,
    venueId: v._id,
    location: { latitude, longitude },
    gallery: v.gallery ?? v.images,
    nextAvailable: v.nextAvailableSlot
      ? formatNextAvailable(v.nextAvailableSlot.date, v.nextAvailableSlot.startTime)
      : undefined,
  };
}

function mapBackendPitch(p: any): Pitch {
  return { ...p, pitchId: p._id };
}

function mapBackendSlot(s: any): Slot {
  return { ...s, slotId: s._id };
}

function mapBackendReview(r: any): Review {
  return {
    ...r,
    reviewId: r._id,
    ownerReply: r.ownerResponse
      ? { message: r.ownerResponse.comment, repliedAt: r.ownerResponse.respondedAt }
      : undefined,
  };
}

function mapBackendBooking(b: any): Booking {
  const pName = b.category === 'maintenance'
    ? 'Maintenance Block'
    : (typeof b.playerId === 'object' && b.playerId?.name
        ? b.playerId.name
        : (b.playerName || (b.teamName && b.teamName !== 'Walk-in' ? b.teamName : (b.phone ? `Customer (${b.phone})` : (b.teamName || 'Walk-in Customer')))));

  const bookingCode = b.bookingRef || b.code || (b._id ? `BK-${b._id.slice(-6)}` : 'BK-REF');

  return {
    ...b,
    bookingId: b.bookingId ?? b._id,
    bookingRef: b.bookingRef ?? bookingCode,
    code: bookingCode,
    playerName: pName,
  };
}

function mapBackendNotification(n: any) {
  return {
    ...n,
    notifId: n.notifId ?? n.id ?? n._id ?? `notif-${Math.random().toString(36).substring(2, 9)}`,
    isRead: n.isRead ?? n.read ?? false,
    body: n.body ?? n.message ?? '',
    createdAt: n.createdAt ?? n.date ?? new Date(),
  };
}

// The Promotion model has no color/image/brand — the banner card needs a solid
// backgroundColor or its hardcoded white text/icons are invisible on the light page background.
const OFFER_COLORS = ['#1A6B3A', '#237A46', '#B5581A', '#2C74B8', '#0D3B20'];
function mapBackendOffer(o: any, i: number): Offer {
  return { ...o, id: o._id, color: OFFER_COLORS[i % OFFER_COLORS.length] };
}

function mapBackendStaffMember(s: any): StaffMember {
  return {
    ...s,
    id: s.id ?? s._id ?? s.assignmentId ?? `staff-${Math.random().toString(36).substring(2, 9)}`,
    createdAt: s.createdAt ?? s.joinedAt ?? new Date().toISOString(),
    permissions: Array.isArray(s.permissions) ? s.permissions : [],
  };
}

function mapBackendPayoutTransaction(tx: any): PayoutTransaction {
  return {
    ...tx,
    id: tx.id ?? tx._id ?? `tx-${Math.random().toString(36).substring(2, 9)}`,
  };
}

const ApiDataService = {
  // ─── Profile ────────────────────────────────────────────────────────────────
  getCurrentUser: () => api.get('/profile').then((r) => r.data.user),
  updateProfile: (data: { name?: string; email?: string; city?: string }) =>
    api.put('/profile', data).then((r) => r.data.user),
  // Verified email change (ET-040): the server only switches the address after the code sent to it is confirmed.
  requestEmailChangeCode: (email: string) =>
    api.post('/profile/email/request-otp', { email }).then((r) => r.data as { resendCooldownSeconds?: number }),
  confirmEmailChange: (email: string, otp: string) =>
    api.put('/profile/email/confirm', { email, otp }).then((r) => r.data.user),
  // Staff invitations are opt-in: the invitee accepts (role becomes staff) or declines.
  getStaffInvitations: () =>
    api.get('/profile/staff-invitations').then((r) => (r.data.invitations ?? []) as Array<{
      assignmentId: string;
      venue: { _id: string; name: string; address?: string } | null;
      invitedBy: { name: string } | null;
      permissions: string[];
      invitedAt?: string;
    }>),
  acceptStaffInvitation: (assignmentId: string) =>
    api.post(`/profile/staff-invitations/${assignmentId}/accept`).then((r) => r.data),
  declineStaffInvitation: (assignmentId: string) =>
    api.post(`/profile/staff-invitations/${assignmentId}/decline`).then((r) => r.data),
  uploadAvatar: (localUri: string) => {
    const formData = new FormData();
    formData.append('avatar', { uri: localUri, name: 'avatar.jpg', type: 'image/jpeg' } as any);
    return api.post('/profile/avatar', formData).then((r) => r.data.user);
  },

  // ─── Venues ─────────────────────────────────────────────────────────────────
  getVenues: (params?: { city?: string; minRating?: number; sort?: string; format?: string; date?: string; time?: string }) =>
    api.get('/venues', { params: { ...params, city: LAUNCH_CITY ?? params?.city } }).then((r) => r.data.venues.map(mapBackendVenue)),
  getVenue: (venueId: string) =>
    api.get(`/venues/${venueId}`).then((r) => ({
      venue: mapBackendVenue(r.data.venue),
      pitches: (r.data.pitches ?? []).map(mapBackendPitch),
      reviews: (r.data.reviews ?? []).map(mapBackendReview),
    })),
  getSlots: (_venueId: string, pitchId: string, date: string) =>
    api.get(`/venues/${_venueId}/slots`, { params: { pitchId, date } }).then((r) => r.data.slots.map(mapBackendSlot)),
  getReviews: (venueId: string, page = 1, limit = 10) =>
    api.get(`/venues/${venueId}/reviews`, { params: { page, limit } }).then((r) => r.data.reviews.map(mapBackendReview)),

  // ─── Bookings ────────────────────────────────────────────────────────────────
  getBookings: (status?: 'upcoming' | 'past') =>
    api.get('/bookings', { params: { status } }).then((r) => r.data.bookings.map(mapBackendBooking)),
  getUpcomingBookings: () => DataService.getBookings('upcoming'),
  getPastBookings: () => DataService.getBookings('past'),
  createBooking: (slotId: string, paymentMethod: 'bkash' | 'nagad', couponCode?: string, usePoints?: boolean) =>
    api.post('/bookings', { slotId, paymentMethod, couponCode, ...(usePoints ? { usePoints: true } : {}) }).then((r) => mapBackendBooking(r.data.booking)),
  /** What the player's points would save on a booking of this price (after any coupon). */
  getPointsRedemption: (price: number) =>
    api.get('/profile/points-redemption', { params: { price } }).then((r) => r.data as import('../utils/checkout').PointsPreview),
  /** The live ads for one placement; the caller filters out anything unusable. */
  getAds: (position = 'home_hero') => api.get('/ads', { params: { position } }).then((r) => r.data.ads as unknown[]),
  /** Marks that the players have arrived (owners and assigned staff). */
  checkInBooking: (bookingId: string) => api.post(`/owner/bookings/${bookingId}/check-in`).then((r) => mapBackendBooking(r.data.booking)),
  /** One booking of the signed-in player. */
  getBooking: (bookingId: string) => api.get(`/bookings/${bookingId}`).then((r) => mapBackendBooking(r.data.booking)),
  /** Where to send the online payment: only methods with a number set up are listed (an empty list means online booking is off). */
  getPaymentInstructions: () =>
    api.get('/bookings/payment-instructions').then((r) => r.data as import('../utils/payment').PaymentInstructions),
  /**
   * Sends the bKash / Nagad transaction ID. This does NOT confirm the booking: an admin checks the ID against the money
   * received first, so the booking comes back with paymentStatus 'submitted'.
   */
  payBooking: (bookingId: string, trxId: string) =>
    api.post(`/bookings/${bookingId}/pay`, { trxId }).then((r) => mapBackendBooking(r.data.booking)),
  cancelBooking: (bookingId: string, reason?: string) =>
    api.put(`/bookings/${bookingId}/cancel`, { reason }).then((r) => mapBackendBooking(r.data.booking)),
  validateCoupon: (slotId: string, code: string) =>
    api.post('/bookings/validate-coupon', { slotId, code }).then((r) => r.data),

  // ─── Profile extras ──────────────────────────────────────────────────────────
  getFavorites: () => api.get('/profile/favorites').then((r) => r.data.venues.map(mapBackendVenue)),
  addFavorite: (venueId: string) => api.post(`/profile/favorites/${venueId}`),
  removeFavorite: (venueId: string) => api.delete(`/profile/favorites/${venueId}`),
  getMilestones: () => api.get('/profile/milestones').then((r) => r.data),
  getOffers: () => api.get('/profile/offers').then((r) => r.data.offers.map(mapBackendOffer)),
  getReferral: () => api.get('/profile/referral').then((r) => r.data),
  getNotifications: () => api.get('/profile/notifications').then((r) => r.data.notifications.map(mapBackendNotification)),
  getUnreadCount: () => api.get('/profile/notifications').then((r) => r.data.unread ?? 0),
  markNotificationRead: (id: string) => api.put(`/profile/notifications/${id}/read`),
  markNotificationsRead: () => api.put('/profile/notifications/read'),
  updatePushToken: (payload: {
    deviceId: string;
    platform: 'ios' | 'android' | 'web';
    pushToken: string;
    appVersion?: string;
  }) => api.put('/auth/push-token', payload),

  // ─── Friends ─────────────────────────────────────────────────────────────────
  getFriends: () => api.get('/friends').then((r) => r.data.friends),
  getFriendRequests: () => api.get('/friends/requests').then((r) => r.data.requests),
  lookupFriendByCode: (code: string) => api.get('/friends/lookup', { params: { code } }).then((r) => r.data),
  sendFriendRequest: (userId: string) => api.post(`/friends/request/${userId}`),
  acceptFriendRequest: (friendshipId: string) => api.put(`/friends/${friendshipId}/accept`),
  declineFriendRequest: (friendshipId: string) => api.put(`/friends/${friendshipId}/decline`),
  /** Removes a friend, or cancels a request you sent. */
  removeFriend: (friendshipId: string) => api.delete(`/friends/${friendshipId}`),

  // ─── Reviews ─────────────────────────────────────────────────────────────────
  submitReview: (data: {
    bookingId: string;
    authenticityRating: number;
    visibilityRating: number;
    hygieneRating: number;
    facilityRating: number;
    serviceRating: number;
    comment: string;
  }, photos: PickedPhoto[] = []) => {
    if (!photos.length) return api.post('/reviews', data).then((r) => r.data.review);
    // With photos the review goes as multipart/form-data (every field as text; the server turns the ratings back into numbers).
    const form = new FormData();
    for (const [key, value] of Object.entries(data)) form.append(key, String(value));
    photos.forEach((p, i) => form.append('photos', photoPart(p, i, 'review') as any));
    return api.post('/reviews', form, { timeout: UPLOAD_TIMEOUT_MS }).then((r) => r.data.review);
  },
  /** Flags a photo on someone else's review for an admin to look at. */
  reportReviewPhoto: (reviewId: string, photoUrl: string, reason: string) =>
    api.post(`/reviews/${reviewId}/photos/report`, { photoUrl, reason }).then(() => undefined),

  // ─── Owner — Dashboard ────────────────────────────────────────────────────────
  getOwnerNotifications: () => api.get('/owner/notifications').then((r) => r.data.notifications.map(mapBackendNotification)),
  markOwnerNotificationRead: (id: string) => api.put(`/owner/notifications/${id}/read`),
  markOwnerNotificationsRead: () => api.put('/owner/notifications/read'),
  getOwnerStats: () => api.get('/owner/dashboard').then((r) => r.data),
  // What the signed-in staff member may do, per venue (ET-052). Owners get an empty list.
  getStaffAccess: () =>
    api.get('/owner/staff/me').then((r) => (r.data.assignments ?? []) as Array<{ venueId: string; venueName: string; permissions: import('../utils/staffAccess').StaffPermission[] }>),
  getOwnerRecentBookings: () => api.get('/owner/dashboard/recent-bookings').then((r) => r.data.bookings.map(mapBackendBooking)),

  // ─── Owner — Grounds / Pitches ────────────────────────────────────────────────
  getOwnerVenues: () => api.get('/owner/grounds').then((r) => (r.data.venues ?? []).map(mapBackendVenue)),
  createVenue: (data: object) => api.post('/owner/grounds', data).then((r) => r.data.venue),
  updateVenue: (venueId: string, data: object) =>
    api.put(`/owner/grounds/${venueId}`, data).then((r) => r.data.venue),
  uploadVenuePhotos: (venueId: string, localUris: string[]) => {
    const formData = new FormData();
    localUris.forEach((uri, i) => formData.append('photos', { uri, name: `photo${i}.jpg`, type: 'image/jpeg' } as any));
    return api.post(`/owner/grounds/${venueId}/photos`, formData).then((r) => r.data.venue);
  },
  deleteVenuePhoto: (venueId: string, photoUrl: string) =>
    api.delete(`/owner/grounds/${venueId}/photos`, { data: { photoUrl } }).then((r) => r.data.venue),
  setVenueCoverImage: (venueId: string, coverImage: string) =>
    api.patch(`/owner/grounds/${venueId}/cover-image`, { coverImage }).then((r) => r.data.venue),
  createPitch: (venueId: string, data: object) =>
    api.post(`/owner/grounds/${venueId}/pitches`, data).then((r) => r.data.pitch),
  updatePitch: (venueId: string, pitchId: string, data: object) =>
    api.put(`/owner/grounds/${venueId}/pitches/${pitchId}`, data).then((r) => r.data.pitch),
  deletePitch: (venueId: string, pitchId: string) =>
    api.delete(`/owner/grounds/${venueId}/pitches/${pitchId}`),
  submitPricingRequest: (venueId: string, data: { requestedDayRate: number; requestedNightRate: number; reason: string }) =>
    api.post(`/owner/grounds/${venueId}/pricing-requests`, data).then((r) => r.data.request),
  getPricingRequests: (venueId?: string) =>
    api.get('/owner/grounds/pricing-requests/mine').then((r) => {
      const list = r.data.requests ?? [];
      return venueId ? list.filter((req: any) => req.venueId === venueId) : list;
    }),

  // ─── Owner — Slots ────────────────────────────────────────────────────────────
  getOwnerSlots: (venueId: string, date: string, pitchId?: string) =>
    api.get('/owner/slots', { params: { venueId, date, pitchId } }).then((r) => (r.data.slots ?? []).map(mapBackendSlot)),
  createSlot: (data: object) => api.post('/owner/slots', data).then((r) => r.data.slot),
  createBulkSlots: (data: object) => api.post('/owner/slots/bulk', data).then((r) => r.data),
  updateSlot: (slotId: string, data: { price?: number; status?: string }) =>
    api.put(`/owner/slots/${slotId}`, data).then((r) => r.data.slot),
  deleteSlot: (slotId: string) => api.delete(`/owner/slots/${slotId}`),

  // ─── Owner — Bookings ─────────────────────────────────────────────────────────
  createManualBooking: (data: object) =>
    api.post('/owner/bookings/manual', data).then((r) => mapBackendBooking(r.data.booking)),
  getOwnerBookings: (params?: { status?: string; search?: string; page?: number; limit?: number }) =>
    api.get('/owner/bookings', { params }).then((r) => (r.data.bookings ?? []).map(mapBackendBooking)),
  getBookingReceipt: (bookingId: string) =>
    api.get(`/owner/bookings/${bookingId}/receipt`).then((r) => mapBackendBooking(r.data.booking)),
  updateBookingStatus: (bookingId: string, data: { status?: string; paymentStatus?: string }) =>
    api.put(`/owner/bookings/${bookingId}/status`, data).then((r) => mapBackendBooking(r.data.booking)),
  notifyPlayer: (bookingId: string, data?: { title?: string; message?: string }) =>
    api.post(`/owner/bookings/${bookingId}/notify`, data),

  // ─── Owner — Reviews ──────────────────────────────────────────────────────────
  getOwnerReviews: (venueId: string, page = 1, limit = 20) =>
    api.get(`/owner/reviews/${venueId}`, { params: { page, limit } }).then((r) => ({
      reviews: (r.data.reviews ?? []).map(mapBackendReview),
      total: r.data.total ?? 0,
    })),
  replyToReview: (venueId: string, reviewId: string, comment: string) =>
    api.post(`/owner/reviews/${venueId}/${reviewId}/respond`, { comment }).then((r) => r.data.review),

  // ─── Owner — Reports ──────────────────────────────────────────────────────────
  getReportSummary: (period: 'week' | 'month') =>
    api.get('/owner/reports/summary', { params: { period } }).then((r) => r.data),
  getWeeklyChart: () => api.get('/owner/reports/weekly').then((r) => r.data.chart),
  getTopGrounds: () => api.get('/owner/reports/top-grounds').then((r) => r.data.grounds),
  getTransactions: (page = 1, limit = 10) =>
    api.get('/owner/reports/transactions', { params: { page, limit } }).then((r) => ({
      ...r.data,
      transactions: (r.data.transactions ?? []).map(mapBackendBooking),
    })),

  // ─── Owner — Payouts ──────────────────────────────────────────────────────────
  getPayoutMethods: () => api.get('/owner/payouts/methods').then((r) => r.data.methods),
  addBankAccount: (data: object) => api.post('/owner/payouts/bank', data).then((r) => r.data.method),
  updateBankAccount: (id: string, data: object) =>
    api.put(`/owner/payouts/bank/${id}`, data).then((r) => r.data.method),
  deleteBankAccount: (id: string) => api.delete(`/owner/payouts/bank/${id}`),
  addMfsGateway: (data: object) => api.post('/owner/payouts/mfs', data).then((r) => r.data.method),
  updateMfsGateway: (id: string, data: object) =>
    api.put(`/owner/payouts/mfs/${id}`, data).then((r) => r.data.method),
  deleteMfsGateway: (id: string) => api.delete(`/owner/payouts/mfs/${id}`),
  setDefaultPayoutMethod: (id: string) =>
    api.put(`/owner/payouts/${id}/default`).then((r) => r.data.method),
  getPayoutSchedule: () => api.get('/owner/payouts/schedule').then((r) => r.data),
  getPayoutBalance: (): Promise<PayoutBalanceSummary> =>
    api.get('/owner/payouts/balance').then((r) => r.data),
  getPayoutTransactions: (): Promise<PayoutTransaction[]> =>
    api
      .get('/owner/payouts/history')
      .then((r) => (r.data.history ?? r.data.transactions ?? []).map(mapBackendPayoutTransaction)),
  requestPayout: (data: { amount: number; destination: string; method: string; notes?: string }): Promise<PayoutTransaction> =>
    api.post('/owner/payouts/request', data).then((r) => mapBackendPayoutTransaction(r.data.transaction ?? r.data)),

  // ─── Owner — Staff & Team ────────────────────────────────────────────────────
  getStaffMembers: (): Promise<StaffMember[]> =>
    api.get('/owner/staff').then((r) => (r.data.staff ?? []).map(mapBackendStaffMember)),
  getPermissionOptions: (): Promise<PermissionOption[]> =>
    api.get('/owner/staff/permissions').then((r) => r.data.permissions ?? []),
  inviteStaffMember: (data: { name: string; email: string; phone?: string; permissions?: StaffPermission[] }): Promise<StaffMember> =>
    api.post('/owner/staff', data).then((r) => mapBackendStaffMember(r.data.staff ?? r.data)),
  updateStaffPermissions: (staffId: string, permissions: StaffPermission[]): Promise<StaffMember> =>
    api.put(`/owner/staff/${staffId}/permissions`, { permissions }).then((r) => mapBackendStaffMember(r.data.staff ?? r.data)),
  revokeStaffMember: (staffId: string): Promise<null> =>
    api.delete(`/owner/staff/${staffId}`).then(() => null),

  // ─── Owner — Security ─────────────────────────────────────────────────────────
  getSecuritySettings: () => api.get('/owner/security').then((r) => r.data),
  toggle2FA: (enabled: boolean) => api.put('/owner/security/2fa', { enabled }).then((r) => r.data),
  toggleBiometric: (enabled: boolean) => api.put('/owner/security/biometric', { enabled }).then((r) => r.data),
  getDevices: () => api.get('/owner/security/devices').then((r) => r.data.devices),
  revokeDevice: (deviceId: string) => api.delete(`/owner/security/devices/${deviceId}`),
  revokeAllDevices: () => api.post('/owner/security/devices/revoke-all'),

  // ─── Owner — Onboarding ───────────────────────────────────────────────────────
  getMyApplication: () => api.get('/owner/onboarding').then((r) => r.data),
  submitIdentity: (nidName: string, nidNumber: string, photoUris: string[]) => {
    const formData = new FormData();
    formData.append('nidName', nidName);
    formData.append('nidNumber', nidNumber);
    photoUris.forEach((uri, i) => formData.append('photos', { uri, name: `nid${i}.jpg`, type: 'image/jpeg' } as any));
    return api.post('/owner/onboarding/identity', formData).then((r) => r.data);
  },
  submitGround: (data: object) => api.post('/owner/onboarding/ground', data).then((r) => r.data),
  submitBusinessDetails: (data: object) => api.put('/owner/onboarding/business', data).then((r) => r.data),
  uploadTaxDocuments: (docUris: string[]) => {
    const formData = new FormData();
    docUris.forEach((uri, i) => formData.append('documents', { uri, name: `doc${i}.jpg`, type: 'image/jpeg' } as any));
    return api.post('/owner/onboarding/tax-documents', formData).then((r) => r.data);
  },
};

// One switch: MOCK_MODE serves static data from mockData.ts, otherwise the real API.
export const DataService: typeof ApiDataService =
  MOCK_MODE ? (MockDataService as unknown as typeof ApiDataService) : ApiDataService;
