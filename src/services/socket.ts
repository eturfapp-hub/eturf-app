import { io, Socket } from 'socket.io-client';
import { API_BASE_URL } from './api';
import { MOCK_MODE } from '../config';
import { useAuthStore } from '../store/authStore';
import type { Notification as NotifModel } from '../types/models';

let socket: Socket | null = null;

function getSocket(): Socket {
  if (!socket) {
    const token = useAuthStore.getState().token;
    socket = io(API_BASE_URL, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
      auth: token ? { token } : undefined,
    });
  }
  return socket;
}

/** Reconnects the socket so the server authenticates the latest JWT and joins user:<id>. */
export function reconnectSocketWithAuth(): void {
  if (MOCK_MODE) return;
  const token = useAuthStore.getState().token;
  if (socket) {
    socket.auth = token ? { token } : {};
    if (socket.connected) {
      socket.disconnect();
    }
    socket.connect();
  } else {
    getSocket();
  }
}

export function joinVenueRoom(venueId: string): void {
  if (MOCK_MODE) return;
  getSocket().emit('join:venue', venueId);
}

export function leaveVenueRoom(venueId: string): void {
  if (MOCK_MODE) return;
  getSocket().emit('leave:venue', venueId);
}

export function onSlotUpdate(
  cb: (data: { slotId: string; status: string; date: string }) => void
): () => void {
  if (MOCK_MODE) return () => {};
  const s = getSocket();
  s.on('slot:update', cb);
  return () => s.off('slot:update', cb);
}

export function onNewNotification(cb: (notif: NotifModel) => void): () => void {
  if (MOCK_MODE) return () => {};
  const s = getSocket();
  s.on('notification:new', cb);
  return () => s.off('notification:new', cb);
}

export function onSocketConnect(cb: () => void): () => void {
  if (MOCK_MODE) return () => {};
  const s = getSocket();
  s.on('connect', cb);
  return () => s.off('connect', cb);
}

export function disconnectSocket(): void {
  socket?.disconnect();
  socket = null;
}
