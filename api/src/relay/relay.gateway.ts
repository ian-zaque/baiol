import { Logger } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { dinosaurNickname } from './dinosaur-names';
import { RelayError, RelayService } from './relay.service';
import {
  HOST_PRESENCE_ID,
  MAX_HOST_LISTS,
  MAX_TOKEN_BATCH,
  type ListStatus,
  type RegisteredList,
  type RpcMethod,
  type RpcResult,
} from './relay.types';

type SocketRole = 'host' | 'guest';

type RelaySocketData = {
  role?: SocketRole;
  ownerId?: string;
  shareToken?: string;
  guestId?: string;
  displayName?: string;
};

@WebSocketGateway({
  cors: { origin: true, credentials: true },
})
export class RelayGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(RelayGateway.name);

  @WebSocketServer()
  server!: Server;

  constructor(private readonly relay: RelayService) {}

  handleConnection(client: Socket) {
    try {
      const role = handshakeRole(client);
      if (role === 'host') {
        const ownerId = stringAuth(client, 'ownerId');
        const ownerSecret = stringAuth(client, 'ownerSecret');
        if (!ownerId || !ownerSecret) {
          client.disconnect();
          return;
        }
        this.relay.registerHost(ownerId, ownerSecret, client.id);
        setSocketData(client, { role: 'host', ownerId });
        client.emit('ready');
        return;
      }

      if (role === 'guest') {
        const shareToken = stringAuth(client, 'shareToken');
        const guestId = stringAuth(client, 'guestId');
        if (!shareToken || !guestId) {
          client.disconnect();
          return;
        }
        const displayName =
          stringAuth(client, 'displayName') || dinosaurNickname(guestId);
        setSocketData(client, {
          role: 'guest',
          shareToken,
          guestId,
          displayName,
        });
        this.relay.addGuest(client.id, shareToken);
        void client.join(roomName(shareToken));
        this.relay.addPresence(shareToken, client.id, {
          id: guestId,
          email: '',
          display_name: displayName,
        });
        client.emit('ready');
        client.emit('list.status', {
          token: shareToken,
          status: this.relay.statusOf(shareToken),
        });
        this.emitPresence(shareToken);
        return;
      }

      client.disconnect();
    } catch (error) {
      this.logger.warn(`Socket rejected: ${(error as Error).message}`);
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    const data = socketData(client);
    const role = data.role;
    const token = data.shareToken;
    const hostTokens =
      role === 'host' ? this.relay.tokensForHostSocket(client.id) : [];
    this.relay.removeSocket(client.id);
    if (role === 'host') {
      for (const shareToken of hostTokens) {
        this.broadcastStatus(shareToken, this.relay.statusOf(shareToken));
        this.relay.leavePresence(client.id, shareToken);
        this.emitPresence(shareToken);
      }
    }
    if (role === 'guest' && token) {
      this.emitPresence(token);
    }
  }

  @SubscribeMessage('registerLists')
  registerLists(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { lists?: RegisteredList[] },
  ) {
    if (socketData(client).role !== 'host') return { ok: false };
    const previous = new Set(this.relay.tokensForHostSocket(client.id));
    const lists = Array.isArray(body?.lists)
      ? body.lists.slice(0, MAX_HOST_LISTS)
      : [];
    const tokens = this.relay.registerLists(client.id, lists);
    for (const token of tokens) {
      void client.join(roomName(token));
      this.relay.addPresence(token, client.id, {
        id: HOST_PRESENCE_ID,
        email: '',
        display_name: 'Host',
      });
      this.broadcastStatus(token, 'online');
      this.emitPresence(token);
      previous.delete(token);
    }
    for (const token of previous) {
      void client.leave(roomName(token));
      this.relay.leavePresence(client.id, token);
      this.broadcastStatus(token, this.relay.statusOf(token));
      this.emitPresence(token);
    }
    return { ok: true, tokens };
  }

  @SubscribeMessage('announceDeleted')
  announceDeleted(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { tokens?: string[] },
  ) {
    if (socketData(client).role !== 'host') return { ok: false };
    const tokens = Array.isArray(body?.tokens)
      ? body.tokens.slice(0, MAX_TOKEN_BATCH)
      : [];
    const marked = this.relay.announceDeleted(client.id, tokens);
    for (const token of marked) {
      void client.leave(roomName(token));
      this.relay.leavePresence(client.id, token);
      this.broadcastStatus(token, 'deleted');
      this.emitPresence(token);
    }
    return { ok: true, tokens: marked };
  }

  @SubscribeMessage('rpc_result')
  rpcResult(@ConnectedSocket() client: Socket, @MessageBody() body: RpcResult) {
    try {
      this.relay.completeRpc(client.id, body);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: (error as Error).message };
    }
  }

  @SubscribeMessage('list_snapshot')
  listSnapshot(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { token?: string; list?: unknown },
  ) {
    if (
      socketData(client).role !== 'host' ||
      !body?.token ||
      !this.relay.ownsToken(client.id, body.token)
    ) {
      return { ok: false };
    }
    this.server.to(roomName(body.token)).emit('list.updated', {
      token: body.token,
      list: body.list,
    });
    return { ok: true };
  }

  async callHost(token: string, method: RpcMethod, payload?: unknown) {
    const { request, result } = this.relay.beginRpc(token, method, payload);
    const socketId = this.relay.hostSocketFor(token);
    if (!socketId) {
      throw new RelayError(
        'The host is offline. Open Baiol on the host device.',
        'offline',
        503,
      );
    }
    this.server.to(socketId).emit('rpc', request);
    const data = await result;
    if (method !== 'getList') {
      this.server.to(roomName(token)).emit('list.updated', {
        token,
        list: data,
      });
    }
    return data;
  }

  broadcastStatus(token: string, status: ListStatus) {
    this.server.to(roomName(token)).emit('list.status', { token, status });
  }

  private emitPresence(token: string) {
    this.server.to(roomName(token)).emit('presence', {
      token,
      users: this.relay.presenceUsers(token),
    });
  }
}

function handshakeAuth(client: Socket): Record<string, unknown> {
  const auth: unknown = client.handshake.auth;
  if (!auth || typeof auth !== 'object') return {};
  return auth as Record<string, unknown>;
}

function handshakeRole(client: Socket): SocketRole | undefined {
  const role = handshakeAuth(client).role;
  return role === 'host' || role === 'guest' ? role : undefined;
}

function stringAuth(client: Socket, key: string): string | undefined {
  const value = handshakeAuth(client)[key];
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

function socketData(client: Socket): RelaySocketData {
  const data: unknown = client.data;
  if (!data || typeof data !== 'object') return {};
  const record = data as Record<string, unknown>;
  return {
    role:
      record.role === 'host' || record.role === 'guest'
        ? record.role
        : undefined,
    ownerId: typeof record.ownerId === 'string' ? record.ownerId : undefined,
    shareToken:
      typeof record.shareToken === 'string' ? record.shareToken : undefined,
    guestId: typeof record.guestId === 'string' ? record.guestId : undefined,
    displayName:
      typeof record.displayName === 'string' ? record.displayName : undefined,
  };
}

function setSocketData(client: Socket, next: RelaySocketData) {
  client.data = { ...socketData(client), ...next };
}

function roomName(token: string) {
  return `share:${token}`;
}
