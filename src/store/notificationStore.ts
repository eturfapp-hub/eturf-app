import { create } from 'zustand';
import { DataService } from '../services/data.service';
import type { Notification as NotifModel } from '../types/models';

interface NotificationState {
  items: NotifModel[];
  unreadCount: number;
  loading: boolean;
  fetchNotifications: (isOwner: boolean, silent?: boolean) => Promise<void>;
  prependNotification: (notif: NotifModel) => void;
  markRead: (id: string, isOwner: boolean) => void;
  markAllRead: (isOwner: boolean) => void;
  reset: () => void;
}

function countUnread(items: NotifModel[]): number {
  return items.reduce((acc, n) => (n.isRead ? acc : acc + 1), 0);
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
  items: [],
  unreadCount: 0,
  loading: false,

  fetchNotifications: async (isOwner, silent = false) => {
    if (!silent && get().items.length === 0) {
      set({ loading: true });
    }
    try {
      const data = isOwner
        ? await DataService.getOwnerNotifications()
        : await DataService.getNotifications();
      const items: NotifModel[] = data ?? [];
      set({ items, unreadCount: countUnread(items) });
    } catch {
      // Non-fatal: keep existing items on transient network failure
    } finally {
      if (!silent) {
        set({ loading: false });
      }
    }
  },

  prependNotification: (notif) => {
    set((state) => {
      if (state.items.some((n) => n.notifId === notif.notifId)) {
        return state;
      }
      const next = [notif, ...state.items];
      return { items: next, unreadCount: countUnread(next) };
    });
  },

  markRead: (id, isOwner) => {
    // If the server did not record it, re-sync so the UI does not claim a read state the server lacks.
    const req = isOwner ? DataService.markOwnerNotificationRead(id) : DataService.markNotificationRead(id);
    req.catch(() => get().fetchNotifications(isOwner, true));
    set((state) => {
      const next = state.items.map((n) => (n.notifId === id ? { ...n, isRead: true } : n));
      return { items: next, unreadCount: countUnread(next) };
    });
  },

  markAllRead: (isOwner) => {
    const req = isOwner
      ? DataService.markOwnerNotificationsRead()
      : DataService.markNotificationsRead();
    req.catch(() => get().fetchNotifications(isOwner, true));
    set((state) => ({
      items: state.items.map((n) => ({ ...n, isRead: true })),
      unreadCount: 0,
    }));
  },

  reset: () => set({ items: [], unreadCount: 0, loading: false }),
}));
