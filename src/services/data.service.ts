/**
 * DataService — single entry point for all reads the UI needs.
 *
 * Today: returns mock data synchronously wrapped in Promises.
 * Later: replace each method body with a Firestore query. Screen code that
 * `await`s these methods won't need to change.
 */
import {
  currentUser, venues, pitches, slotsForDate, bookings, reviews,
  friends, milestones, offers, supportTopics, ownerStats, notifications, favoriteVenueIds,
  type MockVenue, type MockFriend, type Offer, type Milestone, type SupportTopic,
  type MockNotification,
} from './mockData';
import type { User, Pitch, Slot, Booking, Review } from '../types/models';

const ok = <T>(value: T): Promise<T> => Promise.resolve(value);

export const DataService = {
  getCurrentUser: (): Promise<User> => ok(currentUser),

  getVenues: (): Promise<MockVenue[]> => ok(venues),
  getVenue: (venueId: string): Promise<MockVenue | undefined> =>
    ok(venues.find((v) => v.venueId === venueId)),

  getFavorites: (): Promise<MockVenue[]> =>
    ok(venues.filter((v) => favoriteVenueIds.includes(v.venueId))),

  getPitches: (venueId: string): Promise<Pitch[]> =>
    ok(pitches.filter((p) => p.venueId === venueId)),

  getSlots: (venueId: string, pitchId: string, date: string): Promise<Slot[]> =>
    ok(slotsForDate(venueId, pitchId, date)),

  getReviews: (venueId: string): Promise<Review[]> =>
    ok(reviews.filter((r) => r.venueId === venueId)),

  getBookings: (): Promise<Booking[]> => ok(bookings),
  getUpcomingBookings: (): Promise<Booking[]> =>
    ok(bookings.filter((b) => b.status === 'confirmed' || b.status === 'pending_payment')),
  getPastBookings: (): Promise<Booking[]> =>
    ok(bookings.filter((b) => b.status === 'completed' || b.status === 'cancelled')),

  getFriends: (): Promise<MockFriend[]> => ok(friends),
  getMilestones: (): Promise<Milestone[]> => ok(milestones),
  getOffers: (): Promise<Offer[]> => ok(offers),
  getSupportTopics: (): Promise<SupportTopic[]> => ok(supportTopics),
  getOwnerStats: () => ok(ownerStats),

  getNotifications: (): Promise<MockNotification[]> => ok(notifications),
  getUnreadCount: (): Promise<number> => ok(notifications.filter((n) => !n.isRead).length),
};

export type { MockVenue, MockFriend, Offer, Milestone, SupportTopic, MockNotification };
