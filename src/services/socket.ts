import { io, Socket } from 'socket.io-client';
import { API_BASE_URL } from './api';

let socket: Socket | null = null;

function getSocket(): Socket {
  if (!socket) {
    socket = io(API_BASE_URL, { transports: ['websocket'], autoConnect: true });
  }
  return socket;
}

export function joinVenueRoom(venueId: string): void {
  getSocket().emit('join:venue', venueId);
}

export function leaveVenueRoom(venueId: string): void {
  getSocket().emit('leave:venue', venueId);
}

export function onSlotUpdate(
  cb: (data: { slotId: string; status: string; date: string }) => void
): () => void {
  const s = getSocket();
  s.on('slot:update', cb);
  return () => s.off('slot:update', cb);
}

export function disconnectSocket(): void {
  socket?.disconnect();
  socket = null;
}
