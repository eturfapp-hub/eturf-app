// ET-071: client-side stores (session roles, notifications, staff access).
import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

globalThis.__DEV__ = true;
const { useAuthStore, isOwnerRole } = await import('../src/store/authStore.ts');
const { useNotificationStore } = await import('../src/store/notificationStore.ts');
const { useStaffAccessStore } = await import('../src/store/staffAccessStore.ts');
const { DataService } = await import('../src/services/data.service.ts');

const user = (role, extra = {}) => ({ _id: 'u1', uid: 'U1', phone: '', name: 'A', role, referralCode: 'R', totalPoints: 0, totalBookings: 0, hasOwnerAccount: false, isVerified: true, ...extra });

beforeEach(() => {
  useAuthStore.getState().logout();
  useNotificationStore.getState().reset();
  useStaffAccessStore.getState().reset();
});

test('owners and staff both get the owner panel; players do not', () => {
  assert.equal(isOwnerRole('owner'), true);
  assert.equal(isOwnerRole('staff'), true);
  assert.equal(isOwnerRole('player'), false);
  assert.equal(isOwnerRole(null), false);
});

test('signing in maps the role and the owner-account flag', () => {
  const { setUser } = useAuthStore.getState();
  setUser(user('player'));
  assert.deepEqual([useAuthStore.getState().role, useAuthStore.getState().hasOwnerAccount, useAuthStore.getState().isLoggedIn], ['player', false, true]);
  setUser(user('staff'));
  assert.deepEqual([useAuthStore.getState().role, useAuthStore.getState().hasOwnerAccount], ['owner', true]);
  setUser(user('player', { hasOwnerAccount: true }));
  assert.equal(useAuthStore.getState().hasOwnerAccount, true, 'a player who also owns venues keeps owner access');
});

test('setToken keeps the old refresh token unless a new one is given', () => {
  const s = useAuthStore.getState();
  s.setToken('a', 'r1');
  s.setToken('b');
  assert.deepEqual([useAuthStore.getState().token, useAuthStore.getState().refreshToken], ['b', 'r1']);
  s.setToken('c', null);
  assert.equal(useAuthStore.getState().refreshToken, null);
});

test('logout clears the whole session', () => {
  const s = useAuthStore.getState();
  s.setUser(user('owner'));
  s.setToken('a', 'r');
  s.logout();
  const after = useAuthStore.getState();
  assert.deepEqual([after.user, after.token, after.refreshToken, after.role, after.isLoggedIn, after.hasOwnerAccount], [null, null, null, null, false, false]);
});

const n = (id, isRead = false) => ({ notifId: id, isRead, title: id });

test('notifications: fetch fills the list and counts unread; owners use their own feed', async () => {
  let used = '';
  DataService.getNotifications = async () => { used = 'player'; return [n('a'), n('b', true)]; };
  DataService.getOwnerNotifications = async () => { used = 'owner'; return [n('c'), n('d')]; };
  await useNotificationStore.getState().fetchNotifications(false);
  assert.deepEqual([used, useNotificationStore.getState().items.length, useNotificationStore.getState().unreadCount], ['player', 2, 1]);
  await useNotificationStore.getState().fetchNotifications(true);
  assert.deepEqual([used, useNotificationStore.getState().unreadCount], ['owner', 2]);
  assert.equal(useNotificationStore.getState().loading, false);
});

test('notifications: a failed refresh keeps what is already shown', async () => {
  DataService.getNotifications = async () => [n('a')];
  await useNotificationStore.getState().fetchNotifications(false);
  DataService.getNotifications = async () => { throw new Error('offline'); };
  await useNotificationStore.getState().fetchNotifications(false);
  assert.equal(useNotificationStore.getState().items.length, 1);
  assert.equal(useNotificationStore.getState().loading, false);
});

test('notifications: a pushed notification is added once and counted', () => {
  const { prependNotification } = useNotificationStore.getState();
  prependNotification(n('x'));
  prependNotification(n('x'));
  prependNotification(n('y', true));
  assert.deepEqual([useNotificationStore.getState().items.map((i) => i.notifId), useNotificationStore.getState().unreadCount], [['y', 'x'], 1]);
});

test('notifications: marking read updates the screen and tells the server', async () => {
  DataService.getNotifications = async () => [n('a'), n('b')];
  await useNotificationStore.getState().fetchNotifications(false);
  const sent = [];
  DataService.markNotificationRead = async (id) => { sent.push(id); };
  useNotificationStore.getState().markRead('a', false);
  assert.equal(useNotificationStore.getState().unreadCount, 1);
  assert.deepEqual(sent, ['a']);
});

test('notifications: if the server did not record a read, the list is re-synced from it', async () => {
  let fetches = 0;
  DataService.getNotifications = async () => { fetches++; return [n('a')]; };
  await useNotificationStore.getState().fetchNotifications(false);
  DataService.markNotificationRead = async () => { throw new Error('500'); };
  useNotificationStore.getState().markRead('a', false);
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(fetches, 2);
  assert.equal(useNotificationStore.getState().unreadCount, 1, 'back to what the server says');
});

test('notifications: mark all read', async () => {
  DataService.getOwnerNotifications = async () => [n('a'), n('b')];
  await useNotificationStore.getState().fetchNotifications(true);
  let called = '';
  DataService.markOwnerNotificationsRead = async () => { called = 'owner'; };
  useNotificationStore.getState().markAllRead(true);
  assert.deepEqual([called, useNotificationStore.getState().unreadCount, useNotificationStore.getState().items.every((i) => i.isRead)], ['owner', 0, true]);
});

test('staff access: loads assignments, and fails closed when loading fails', async () => {
  DataService.getStaffAccess = async () => [{ venueId: 'v1', venueName: 'One', permissions: ['manage_profile'] }];
  await useStaffAccessStore.getState().load();
  assert.deepEqual([useStaffAccessStore.getState().loaded, useStaffAccessStore.getState().assignments.length, useStaffAccessStore.getState().loadError], [true, 1, null]);
  DataService.getStaffAccess = async () => { throw new Error('Could not reach server'); };
  await useStaffAccessStore.getState().load();
  const s = useStaffAccessStore.getState();
  assert.deepEqual([s.loaded, s.assignments.length, s.loadError], [false, 0, 'Could not reach server']);
});
