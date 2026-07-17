import api from './api';
import { MOCK_MODE } from '../config';
import { MockDataService } from './mock.service';

const ApiDataService = {
  // ─── Profile ────────────────────────────────────────────────────────────────
  getCurrentUser: () => api.get('/profile').then((r) => r.data.user),
  updateProfile: (data: { name?: string; email?: string; city?: string }) =>
    api.put('/profile', data).then((r) => r.data.user),

  // ─── Venues ─────────────────────────────────────────────────────────────────
  getVenues: (params?: { city?: string; minRating?: number; sort?: string }) =>
    api.get('/venues', { params }).then((r) => r.data.venues),
  getVenue: (venueId: string) =>
    api.get(`/venues/${venueId}`).then((r) => r.data),
  getSlots: (_venueId: string, pitchId: string, date: string) =>
    api.get(`/venues/${_venueId}/slots`, { params: { pitchId, date } }).then((r) => r.data.slots),
  getReviews: (venueId: string, page = 1) =>
    api.get(`/venues/${venueId}/reviews`, { params: { page } }).then((r) => r.data.reviews),

  // ─── Bookings ────────────────────────────────────────────────────────────────
  getBookings: (status?: 'upcoming' | 'past') =>
    api.get('/bookings', { params: { status } }).then((r) => r.data.bookings),
  getUpcomingBookings: () => DataService.getBookings('upcoming'),
  getPastBookings: () => DataService.getBookings('past'),
  createBooking: (slotId: string, paymentMethod: string) =>
    api.post('/bookings', { slotId, paymentMethod }).then((r) => r.data.booking),
  payBooking: (bookingId: string, paymentRef?: string) =>
    api.post(`/bookings/${bookingId}/pay`, { paymentRef }).then((r) => r.data.booking),
  cancelBooking: (bookingId: string, reason?: string) =>
    api.put(`/bookings/${bookingId}/cancel`, { reason }).then((r) => r.data.booking),

  // ─── Profile extras ──────────────────────────────────────────────────────────
  getFavorites: () => api.get('/profile/favorites').then((r) => r.data.venues),
  addFavorite: (venueId: string) => api.post(`/profile/favorites/${venueId}`),
  removeFavorite: (venueId: string) => api.delete(`/profile/favorites/${venueId}`),
  getMilestones: () => api.get('/profile/milestones').then((r) => r.data),
  getOffers: () => api.get('/profile/offers').then((r) => r.data.offers),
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
