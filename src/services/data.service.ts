import api from './api';
import { MOCK_MODE } from '../config';
import { MockDataService } from './mock.service';
import type { Venue, Pitch, Slot, Review, Booking } from '../types/models';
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
  return { ...r, reviewId: r._id };
}

function mapBackendBooking(b: any): Booking {
  return { ...b, bookingId: b._id };
}

// The Promotion model has no color/image/brand — the banner card needs a solid
// backgroundColor or its hardcoded white text/icons are invisible on the light page background.
const OFFER_COLORS = ['#1A6B3A', '#2D9B5A', '#DD6B20', '#3182CE', '#0D3B20'];
function mapBackendOffer(o: any, i: number): Offer {
  return { ...o, id: o._id, color: OFFER_COLORS[i % OFFER_COLORS.length] };
}

// TEMP: only Sylhet is live for now — remove this override once other cities launch.
const LAUNCH_CITY = 'Sylhet';

const ApiDataService = {
  // ─── Profile ────────────────────────────────────────────────────────────────
  getCurrentUser: () => api.get('/profile').then((r) => r.data.user),
  updateProfile: (data: { name?: string; email?: string; city?: string }) =>
    api.put('/profile', data).then((r) => r.data.user),
  uploadAvatar: (localUri: string) => {
    const formData = new FormData();
    formData.append('avatar', { uri: localUri, name: 'avatar.jpg', type: 'image/jpeg' } as any);
    return api.post('/profile/avatar', formData).then((r) => r.data.user);
  },

  // ─── Venues ─────────────────────────────────────────────────────────────────
  getVenues: (params?: { city?: string; minRating?: number; sort?: string; format?: string; date?: string; time?: string }) =>
    api.get('/venues', { params: { ...params, city: LAUNCH_CITY } }).then((r) => r.data.venues.map(mapBackendVenue)),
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
  createBooking: (slotId: string, paymentMethod: string) =>
    api.post('/bookings', { slotId, paymentMethod }).then((r) => mapBackendBooking(r.data.booking)),
  payBooking: (bookingId: string, paymentRef?: string) =>
    api.post(`/bookings/${bookingId}/pay`, { paymentRef }).then((r) => mapBackendBooking(r.data.booking)),
  cancelBooking: (bookingId: string, reason?: string) =>
    api.put(`/bookings/${bookingId}/cancel`, { reason }).then((r) => mapBackendBooking(r.data.booking)),

  // ─── Profile extras ──────────────────────────────────────────────────────────
  getFavorites: () => api.get('/profile/favorites').then((r) => r.data.venues.map(mapBackendVenue)),
  addFavorite: (venueId: string) => api.post(`/profile/favorites/${venueId}`),
  removeFavorite: (venueId: string) => api.delete(`/profile/favorites/${venueId}`),
  getMilestones: () => api.get('/profile/milestones').then((r) => r.data),
  getOffers: () => api.get('/profile/offers').then((r) => r.data.offers.map(mapBackendOffer)),
  getReferral: () => api.get('/profile/referral').then((r) => r.data),
  getNotifications: () => api.get('/profile/notifications').then((r) => r.data.notifications),
  getUnreadCount: () => api.get('/profile/notifications').then((r) => r.data.unread ?? 0),
  markNotificationsRead: () => api.put('/profile/notifications/read'),

  // ─── Friends ─────────────────────────────────────────────────────────────────
  getFriends: () => api.get('/friends').then((r) => r.data.friends),
  sendFriendRequest: (userId: string) => api.post(`/friends/request/${userId}`),
  acceptFriendRequest: (friendshipId: string) => api.put(`/friends/${friendshipId}/accept`),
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
  }) => api.post('/reviews', data).then((r) => r.data.review),

  // ─── Owner ───────────────────────────────────────────────────────────────────
  getOwnerNotifications: () => api.get('/owner/notifications').then((r) => r.data.notifications),
  getOwnerStats: () => api.get('/owner/dashboard').then((r) => r.data),
  getOwnerRecentBookings: () => api.get('/owner/dashboard/recent-bookings').then((r) => r.data.bookings),
  getOwnerVenues: () => api.get('/owner/grounds').then((r) => r.data.venues),
  replyToReview: (reviewId: string, message: string) =>
    api.post(`/owner/reviews/${reviewId}/reply`, { message }).then((r) => r.data.review),
  getOwnerSlots: (venueId: string, date: string) =>
    api.get('/owner/slots', { params: { venueId, date } }).then((r) => r.data.slots),
  createManualBooking: (data: object) =>
    api.post('/owner/bookings/manual', data).then((r) => r.data.booking),
  getOwnerBookings: (params?: { status?: string; search?: string }) =>
    api.get('/owner/bookings', { params }).then((r) => r.data.bookings),
  getReportSummary: (period: 'week' | 'month') =>
    api.get('/owner/reports/summary', { params: { period } }).then((r) => r.data),
  getWeeklyChart: () => api.get('/owner/reports/weekly').then((r) => r.data.chart),
  getTopGrounds: () => api.get('/owner/reports/top-grounds').then((r) => r.data.grounds),
  getTransactions: (page = 1) =>
    api.get('/owner/reports/transactions', { params: { page } }).then((r) => r.data),
  getPayoutMethods: () => api.get('/owner/payouts/methods').then((r) => r.data.methods),
  getSecuritySettings: () => api.get('/owner/security').then((r) => r.data),
  getDevices: () => api.get('/owner/security/devices').then((r) => r.data.devices),
};

// One switch: MOCK_MODE serves static data from mockData.ts, otherwise the real API.
export const DataService: typeof ApiDataService =
  MOCK_MODE ? (MockDataService as unknown as typeof ApiDataService) : ApiDataService;
