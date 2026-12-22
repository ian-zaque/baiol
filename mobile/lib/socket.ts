import { io, Socket } from 'socket.io-client';
import { api } from './api';

export function connectHostSocket(auth: {
  ownerId: string;
  ownerSecret: string;
}): Socket {
  return io(api.url, {
    auth: { role: 'host', ...auth },
    autoConnect: false,
  });
}

export function connectGuestSocket(auth: {
  shareToken: string;
  guestId: string;
  displayName?: string;
}): Socket {
  return io(api.url, {
    auth: { role: 'guest', ...auth },
    autoConnect: false,
  });
}
