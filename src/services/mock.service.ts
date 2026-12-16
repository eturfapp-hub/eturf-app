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
import type {
  PayoutMethod,
  PayoutTransaction,
  PayoutBalanceSummary,
  StaffPermission,
  PermissionOption,
  StaffMember,
} from '../types/models';

const delay = <T>(data: T, ms = 200): Promise<T> =>
  new Promise((resolve) => setTimeout(() => resolve(data), ms));

let favorites = [...favoriteVenueIds];

const mockPayoutBalance: PayoutBalanceSummary = {
  availableBalance: 125000,
  totalSettled: 485000,
  totalProcessing: 32000,
  currency: 'BDT',
};

const mockPayoutMethods: PayoutMethod[] = [
  {
    _id: 'pm-bank-1',
    type: 'bank',
    isActive: true,
    isDefault: true,
    verificationStatus: 'verified',
    settlementCycle: 'T+2 Business Days',
    bankName: 'Eastern Bank Limited',
    accountHolderName: 'Arafat Rahman',
    accountNumber: '1081020084729',
    routingNumber: '095261453',
    branchName: 'Gulshan-2 Branch',
  },
  {
    _id: 'pm-mfs-1',
    type: 'bkash',
    isActive: true,
    isDefault: false,
    verificationStatus: 'verified',
    settlementCycle: 'Instant (1-2 Hours)',
    mfsPhone: '+8801712345678',
  },
];

const mockPayoutTransactions: PayoutTransaction[] = [
  {
    id: 'tx-1',
    reference: 'PAY-2026-9041',
    amount: 35000,
    method: 'Bank Transfer',
    destination: 'Eastern Bank (•••• 4729)',
    status: 'completed',
    createdAt: '2026-10-15T14:30:00Z',
    notes: 'Mid-October booking settlement',
  },
  {
    id: 'tx-2',
    reference: 'PAY-2026-8812',
    amount: 18000,
    method: 'bKash Merchant',
    destination: 'bKash (+8801712345678)',
    status: 'completed',
    createdAt: '2026-10-08T11:00:00Z',
    notes: 'Weekend match revenue',
  },
  {
    id: 'tx-3',
    reference: 'PAY-2026-9214',
    amount: 22000,
    method: 'Bank Transfer',
    destination: 'Eastern Bank (•••• 4729)',
    status: 'processing',
    createdAt: '2026-10-17T18:15:00Z',
    notes: 'Weekly withdrawal request',
  },
  {
    id: 'tx-4',
    reference: 'PAY-2026-9305',
    amount: 10000,
    method: 'bKash Merchant',
    destination: 'bKash (+8801712345678)',
    status: 'pending',
    createdAt: '2026-10-18T09:40:00Z',
    notes: 'Express withdrawal',
  },
];

const mockPermissionOptions: PermissionOption[] = [
  {
    key: 'manage_profile',
    label: 'Manage Turf Profile',
    description: 'Edit venue identity, address, amenities, and photos',
  },
  {
    key: 'manage_pitches',
    label: 'Manage Pitches & Formats',
    description: 'Add, update, and manage pitch dimensions, format and surfaces',
  },
  {
    key: 'request_pricing',
    label: 'Request Price Changes',
    description: 'Submit official slot pricing adjustment requests for review',
  },
  {
    key: 'view_financials',
    label: 'View Financials & Payouts',
    description: 'Access revenue metrics, withdrawal requests, and transaction logs',
  },
  {
    key: 'manage_reviews',
    label: 'Manage Reviews & Ratings',
    description: 'Read player reviews and post official responses',
  },
];

const mockStaffMembers: StaffMember[] = [
  {
    id: 'staff-1',
    name: 'Tanvir Hossain',
    email: 'tanvir@eturf.com',
    phone: '+8801819234567',
    permissions: ['manage_profile', 'manage_pitches', 'manage_reviews'],
    createdAt: '2026-09-12T10:00:00Z',
  },
  {
    id: 'staff-2',
    name: 'Shahriar Kabir',
    email: 'shahriar@eturf.com',
    phone: '+8801912987654',
    permissions: ['view_financials', 'request_pricing'],
    createdAt: '2026-10-01T15:30:00Z',
  },
];

const mockSecuritySettings = {
  biometricEnabled: true,
  phone: '+8801712345678',
};

const mockSecurityDevices = [
  {
    _id: 'dev-curr',
    deviceId: 'curr-device-id',
    deviceName: 'iPhone 15 Pro',
    platform: 'ios' as const,
    appVersion: '1.4.0',
    lastSeen: new Date().toISOString(),
    isCurrent: true,
    location: 'Dhaka, Bangladesh',
    ipAddress: '103.205.132.14',
  },
  {
    _id: 'dev-chrome',
    deviceId: 'chrome-web-id',
    deviceName: 'Chrome on macOS',
    platform: 'web' as const,
    appVersion: 'Web Dashboard v1.4',
    lastSeen: new Date(Date.now() - 3600000 * 3).toISOString(),
    isCurrent: false,
    location: 'Dhaka, Bangladesh',
    ipAddress: '103.205.132.18',
  },
  {
    _id: 'dev-android',
    deviceId: 'samsung-s24-id',
    deviceName: 'Samsung Galaxy S24',
    platform: 'android' as const,
    appVersion: '1.3.8',
    lastSeen: new Date(Date.now() - 86400000 * 2).toISOString(),
    isCurrent: false,
    location: 'Chittagong, Bangladesh',
    ipAddress: '118.179.220.45',
  },
];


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
  requestEmailChangeCode: (_email: string) => delay({ resendCooldownSeconds: 60 }),
  confirmEmailChange: (email: string, _otp: string) => delay({ ...currentUser, email }),
  getStaffInvitations: () => delay([] as Array<{
    assignmentId: string;
    venue: { _id: string; name: string; address?: string } | null;
    invitedBy: { name: string } | null;
    permissions: string[];
    invitedAt?: string;
  }>),
  acceptStaffInvitation: (_assignmentId: string) => delay({}),
  declineStaffInvitation: (_assignmentId: string) => delay({}),
  uploadAvatar: (localUri: string) => delay({ ...currentUser, avatar: { url: localUri, publicId: '' } }),

  // ─── Venues ─────────────────────────────────────────────────────────────────
  getVenues: (_params?: { city?: string; minRating?: number; sort?: string; format?: string; date?: string; time?: string }) =>
    delay(venues),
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
  getPointsRedemption: (price: number) => delay({ enabled: false, availablePoints: 0, takaPerPoint: 1, pointsUsed: 0, discount: 0, payable: price }),
  getAds: (_position?: string) => delay([] as unknown[]),
  checkInBooking: (_bookingId: string) => delay(undefined as unknown),
  createBooking: (slotId: string, paymentMethod: 'bkash' | 'nagad', _couponCode?: string, _usePoints?: boolean) =>
    delay({ ...bookings[0], slotId, paymentMethod, status: 'pending_payment' as const, paymentStatus: 'unpaid' as const }),
  getBooking: (bookingId: string) => delay(bookings.find((b) => b.bookingId === bookingId) ?? bookings[0]),
  getPaymentInstructions: () =>
    delay({ methods: [{ method: 'bkash' as const, label: 'bKash', number: '01700000000' }, { method: 'nagad' as const, label: 'Nagad', number: '01800000000' }], instructions: '', reviewHours: 24 }),
  payBooking: (bookingId: string, trxId: string) =>
    delay({ ...(bookings.find((b) => b.bookingId === bookingId) ?? bookings[0]), status: 'pending_payment' as const, paymentStatus: 'submitted' as const, trxId }),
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
  markNotificationRead: () => delay(undefined),
  markNotificationsRead: () => delay(undefined),

  // ─── Friends ─────────────────────────────────────────────────────────────────
  getFriends: () => delay(friends.map((f) => ({ _id: f.uid, friendshipId: `fs-${f.uid}`, name: f.name, city: 'Sylhet' }))),
  getFriendRequests: () => delay([]),
  lookupFriendByCode: (_code: string) => delay({ user: { _id: 'mock-candidate', name: 'Demo Player', city: 'Sylhet' }, relationship: 'none' as const }),
  sendFriendRequest: (_userId: string) => delay(undefined),
  acceptFriendRequest: (_friendshipId: string) => delay(undefined),
  declineFriendRequest: (_friendshipId: string) => delay(undefined),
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
  }, _photos?: unknown[]) => delay({ ...reviews[0], ...data }),
  reportReviewPhoto: (_reviewId: string, _photoUrl: string, _reason: string) => delay(undefined),

  // ─── Owner — Dashboard ────────────────────────────────────────────────────────
  getOwnerNotifications: () => delay(ownerNotifications),
  markOwnerNotificationsRead: () => delay(undefined),
  getOwnerStats: () => delay(ownerStats),
  getStaffAccess: () => delay([] as Array<{ venueId: string; venueName: string; permissions: import('../utils/staffAccess').StaffPermission[] }>),
  getOwnerRecentBookings: () => delay(ownerStats.recent),

  // ─── Owner — Grounds / Pitches ────────────────────────────────────────────────
  getOwnerVenues: () => delay(venues),
  createVenue: (_data: object) => delay({ ...venues[0], _id: venues[0].venueId }),
  updateVenue: (_venueId: string, _data: object) => delay(venues[0]),
  uploadVenuePhotos: (_venueId: string, _localUris: string[]) => delay(venues[0]),
  createPitch: (_venueId: string, _data: object) => delay(pitches[0]),
  updatePitch: (_venueId: string, _pitchId: string, _data: object) => delay(pitches[0]),
  deletePitch: (_venueId: string, _pitchId: string) => delay(undefined),
  submitPricingRequest: (_venueId: string, data: { requestedDayRate: number; requestedNightRate: number; reason: string }) =>
    delay({
      id: `pr-${Date.now()}`,
      venueId: _venueId,
      requestedDayRate: data.requestedDayRate,
      requestedNightRate: data.requestedNightRate,
      reason: data.reason,
      status: 'pending' as const,
      createdAt: new Date().toISOString(),
    }),
  getPricingRequests: (_venueId?: string) => delay([]),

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
  updateBookingStatus: (bookingId: string, data: { status?: string; paymentStatus?: string }) => {
    const b = bookings.find((item) => item.bookingId === bookingId);
    if (b) {
      if (data.status) b.status = data.status as any;
      if (data.paymentStatus) b.paymentStatus = data.paymentStatus as any;
    }
    return delay(b ?? bookings[0]);
  },
  notifyPlayer: (_bookingId: string, _data?: { title?: string; message?: string }) => delay(undefined),

  // ─── Owner — Reviews ──────────────────────────────────────────────────────────
  getOwnerReviews: (venueId?: string) => {
    const list = venueId ? reviews.filter((r) => r.venueId === venueId) : reviews;
    return delay({ reviews: list, total: list.length });
  },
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
    delay({ transactions: bookings, total: bookings.length }),

  // ─── Owner — Payouts ──────────────────────────────────────────────────────────
  getPayoutMethods: () => delay([...mockPayoutMethods]),
  addBankAccount: (data: any) => {
    const newBank: PayoutMethod = {
      _id: `pm-bank-${Date.now()}`,
      type: 'bank',
      isActive: true,
      isDefault: mockPayoutMethods.length === 0,
      verificationStatus: 'verified',
      settlementCycle: 'T+2 Business Days',
      ...data,
    };
    mockPayoutMethods.push(newBank);
    return delay(newBank);
  },
  updateBankAccount: (id: string, data: any) => {
    const idx = mockPayoutMethods.findIndex((m) => m._id === id);
    if (idx !== -1) mockPayoutMethods[idx] = { ...mockPayoutMethods[idx], ...data };
    return delay(mockPayoutMethods[idx]);
  },
  deleteBankAccount: (id: string) => {
    const idx = mockPayoutMethods.findIndex((m) => m._id === id);
    if (idx !== -1) mockPayoutMethods.splice(idx, 1);
    return delay(undefined);
  },
  addMfsGateway: (data: any) => {
    const newMfs: PayoutMethod = {
      _id: `pm-mfs-${Date.now()}`,
      type: data.type ?? 'bkash',
      isActive: true,
      isDefault: false,
      verificationStatus: 'verified',
      settlementCycle: 'Instant (1-2 Hours)',
      ...data,
    };
    mockPayoutMethods.push(newMfs);
    return delay(newMfs);
  },
  updateMfsGateway: (id: string, data: any) => {
    const idx = mockPayoutMethods.findIndex((m) => m._id === id);
    if (idx !== -1) mockPayoutMethods[idx] = { ...mockPayoutMethods[idx], ...data };
    return delay(mockPayoutMethods[idx]);
  },
  deleteMfsGateway: (id: string) => {
    const idx = mockPayoutMethods.findIndex((m) => m._id === id);
    if (idx !== -1) mockPayoutMethods.splice(idx, 1);
    return delay(undefined);
  },
  setDefaultPayoutMethod: (id: string) => {
    mockPayoutMethods.forEach((m) => { m.isDefault = m._id === id; });
    return delay(mockPayoutMethods.find((m) => m._id === id));
  },
  getPayoutSchedule: () => delay({ cycle: 'Weekly', description: 'Every Sunday at 11:59 PM', minimumAmount: 500, etaDays: '1-3 business days' }),
  getPayoutBalance: () => delay({ ...mockPayoutBalance }),
  getPayoutTransactions: () => delay([...mockPayoutTransactions]),
  requestPayout: (data: { amount: number; destination: string; method: string; notes?: string }) => {
    const newTx: PayoutTransaction = {
      id: `tx-${Date.now()}`,
      reference: `PAY-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      amount: data.amount,
      method: data.method,
      destination: data.destination,
      status: 'pending',
      createdAt: new Date().toISOString(),
      notes: data.notes,
    };
    mockPayoutTransactions.unshift(newTx);
    mockPayoutBalance.availableBalance = Math.max(0, mockPayoutBalance.availableBalance - data.amount);
    mockPayoutBalance.totalProcessing += data.amount;
    return delay(newTx);
  },

  // ─── Owner — Staff & Team ────────────────────────────────────────────────────
  getStaffMembers: () => delay([...mockStaffMembers]),
  getPermissionOptions: () => delay([...mockPermissionOptions]),
  inviteStaffMember: (data: { name: string; email: string; phone?: string; permissions?: StaffPermission[] }) => {
    const newStaff: StaffMember = {
      id: `staff-${Date.now()}`,
      name: data.name,
      email: data.email,
      phone: data.phone,
      permissions: data.permissions ?? ['manage_pitches'],
      createdAt: new Date().toISOString(),
    };
    mockStaffMembers.push(newStaff);
    return delay(newStaff);
  },
  updateStaffPermissions: (staffId: string, permissions: StaffPermission[]) => {
    const idx = mockStaffMembers.findIndex((s) => s.id === staffId);
    if (idx !== -1) {
      mockStaffMembers[idx] = { ...mockStaffMembers[idx], permissions };
      return delay(mockStaffMembers[idx]);
    }
    return delay(mockStaffMembers[0]);
  },
  revokeStaffMember: (staffId: string) => {
    const idx = mockStaffMembers.findIndex((s) => s.id === staffId);
    if (idx !== -1) mockStaffMembers.splice(idx, 1);
    return delay(null);
  },

  // ─── Owner — Security ─────────────────────────────────────────────────────────
  getSecuritySettings: () => delay({ ...mockSecuritySettings }),
  toggle2FA: (_enabled: boolean) => delay(undefined),
  toggleBiometric: (enabled: boolean) => {
    mockSecuritySettings.biometricEnabled = enabled;
    return delay({ biometricEnabled: enabled });
  },
  getDevices: () => delay([...mockSecurityDevices]),
  revokeDevice: (deviceId: string) => {
    const idx = mockSecurityDevices.findIndex((d) => d._id === deviceId);
    if (idx !== -1) mockSecurityDevices.splice(idx, 1);
    return delay(null);
  },
  revokeAllDevices: () => {
    // Keep only the current session
    const current = mockSecurityDevices.find((d) => d.isCurrent);
    mockSecurityDevices.length = 0;
    if (current) mockSecurityDevices.push(current);
    return delay(null);
  },

  // ─── Owner — Onboarding ───────────────────────────────────────────────────────
  getMyApplication: () => delay({ application: null }),
  submitIdentity: (_nidName: string, _nidNumber: string, _photoUris: string[]) => delay(null),
  submitGround: (_data: object) => delay(null),
  submitBusinessDetails: (_data: object) => delay(null),
  uploadTaxDocuments: (_docUris: string[]) => delay({ application: { taxDocuments: [] as string[] } }),
};
