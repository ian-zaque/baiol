import { io, Socket } from 'socket.io-client';
import { api } from './api';

const socketOptions = {
  autoConnect: false,
  reconnection: true,
  reconnectionAttempts: Infinity,
  transports: ['polling', 'websocket'] as ('polling' | 'websocket')[],
  tryAllTransports: true,
};

export function connectHostSocket(auth: {
  ownerId: string;
  ownerSecret: string;
}): Socket {
  return io(api.url, {
    ...socketOptions,
    auth: { role: 'host', ...auth },
  });
}

export function connectGuestSocket(auth: {
  shareToken: string;
  guestId: string;
  displayName?: string;
}): Socket {
  return io(api.url, {
    ...socketOptions,
    auth: { role: 'guest', ...auth },
  });
}
