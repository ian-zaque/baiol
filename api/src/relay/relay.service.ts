import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import {
  ListStatus,
  MAX_HOST_LISTS,
  MAX_TOKEN_BATCH,
  PresenceUser,
  RegisteredList,
  RpcMethod,
  RpcRequest,
  RpcResult,
} from './relay.types';

type HostRecord = {
  ownerId: string;
  ownerSecret: string;
  socketId: string | null;
  tokens: Set<string>;
};

type PendingRpc = {
  resolve: (value: unknown) => void;
  reject: (error: RelayError) => void;
  timer: NodeJS.Timeout;
  token: string;
};

export class RelayError extends Error {
  constructor(
    message: string,
    readonly status: ListStatus | 'forbidden',
    readonly httpStatus: number,
  ) {
    super(message);
  }
}

@Injectable()
export class RelayService {
  private readonly hostsByOwner = new Map<string, HostRecord>();
  private readonly hostsBySocket = new Map<string, string>();
  private readonly tokenOwner = new Map<string, string>();
  private readonly deletedTokens = new Set<string>();
  private readonly pending = new Map<string, PendingRpc>();
  private readonly guestsByToken = new Map<string, Set<string>>();
  private readonly guestToken = new Map<string, string>();
  private readonly presence = new Map<string, Map<string, PresenceUser>>();
  readonly rpcTimeoutMs = 8000;

  registerHost(ownerId: string, ownerSecret: string, socketId: string) {
    const existing = this.hostsByOwner.get(ownerId);
    if (existing && existing.ownerSecret !== ownerSecret) {
      throw new RelayError('Host credentials do not match', 'forbidden', 403);
    }
    if (existing?.socketId && existing.socketId !== socketId) {
      this.dropHostSocket(existing.socketId, false);
    }
    const record: HostRecord = {
      ownerId,
      ownerSecret,
      socketId,
      tokens: existing?.tokens ?? new Set<string>(),
    };
    this.hostsByOwner.set(ownerId, record);
    this.hostsBySocket.set(socketId, ownerId);
    return record;
  }

  registerLists(socketId: string, lists: RegisteredList[]) {
    const host = this.hostBySocket(socketId);
    const nextTokens = new Set<string>();
    const incoming = lists.slice(0, MAX_HOST_LISTS);
    for (const list of incoming) {
      const token = list.shareToken?.trim();
      if (!token) continue;
      const previousOwner = this.tokenOwner.get(token);
      if (previousOwner && previousOwner !== host.ownerId) {
        continue;
      }
      if (this.deletedTokens.has(token)) {
        this.deletedTokens.delete(token);
      }
      this.tokenOwner.set(token, host.ownerId);
      nextTokens.add(token);
    }
    for (const token of host.tokens) {
      if (!nextTokens.has(token) && !this.deletedTokens.has(token)) {
        this.tokenOwner.delete(token);
      }
    }
    host.tokens = nextTokens;
    return [...nextTokens];
  }

  announceDeleted(socketId: string, tokens: string[]) {
    const host = this.hostBySocket(socketId);
    const marked: string[] = [];
    for (const raw of tokens.slice(0, MAX_TOKEN_BATCH)) {
      const token = raw?.trim();
      if (!token) continue;
      const owner = this.tokenOwner.get(token);
      if (owner && owner !== host.ownerId) continue;
      this.deletedTokens.add(token);
      host.tokens.delete(token);
      marked.push(token);
    }
    return marked;
  }

  ownsToken(socketId: string, token: string) {
    return this.tokensForHostSocket(socketId).includes(token);
  }

  statusOf(token: string): ListStatus {
    if (this.deletedTokens.has(token)) return 'deleted';
    const ownerId = this.tokenOwner.get(token);
    if (!ownerId) return 'offline';
    const host = this.hostsByOwner.get(ownerId);
    if (!host?.socketId || !host.tokens.has(token)) return 'offline';
    return 'online';
  }

  hostSocketFor(token: string): string | null {
    if (this.statusOf(token) !== 'online') return null;
    const ownerId = this.tokenOwner.get(token);
    if (!ownerId) return null;
    return this.hostsByOwner.get(ownerId)?.socketId ?? null;
  }

  addGuest(socketId: string, token: string) {
    this.guestToken.set(socketId, token);
    const set = this.guestsByToken.get(token) ?? new Set<string>();
    set.add(socketId);
    this.guestsByToken.set(token, set);
  }

  removeSocket(socketId: string) {
    if (this.hostsBySocket.has(socketId)) {
      this.dropHostSocket(socketId, true);
    }
    const token = this.guestToken.get(socketId);
    if (token) {
      this.guestToken.delete(socketId);
      const set = this.guestsByToken.get(token);
      set?.delete(socketId);
      if (set && set.size === 0) this.guestsByToken.delete(token);
      this.leavePresence(socketId, token);
    }
  }

  guestTokens(): string[] {
    return [...this.guestsByToken.keys()];
  }

  guestSockets(token: string): string[] {
    return [...(this.guestsByToken.get(token) ?? [])];
  }

  tokensForHostSocket(socketId: string): string[] {
    const ownerId = this.hostsBySocket.get(socketId);
    if (!ownerId) return [];
    return [...(this.hostsByOwner.get(ownerId)?.tokens ?? [])];
  }

  isHostSocket(socketId: string) {
    return this.hostsBySocket.has(socketId);
  }

  beginRpc(
    token: string,
    method: RpcMethod,
    payload?: unknown,
  ): {
    request: RpcRequest;
    result: Promise<unknown>;
  } {
    const status = this.statusOf(token);
    if (status === 'deleted') {
      throw new RelayError('The host deleted this list.', 'deleted', 410);
    }
    if (status !== 'online') {
      throw new RelayError(
        'The host is offline. Open Baiol on the host device.',
        'offline',
        503,
      );
    }
    const id = randomUUID();
    const request: RpcRequest = { id, token, method, payload };
    const result = new Promise<unknown>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(
          new RelayError(
            'The host is offline. Open Baiol on the host device.',
            'offline',
            503,
          ),
        );
      }, this.rpcTimeoutMs);
      this.pending.set(id, { resolve, reject, timer, token });
    });
    return { request, result };
  }

  completeRpc(socketId: string, body: RpcResult) {
    if (!this.isHostSocket(socketId)) {
      throw new RelayError(
        'Only the host can answer list requests',
        'forbidden',
        403,
      );
    }
    const pending = this.pending.get(body.id);
    if (!pending) return;
    if (!this.ownsToken(socketId, pending.token)) {
      throw new RelayError(
        'Only the host can answer list requests',
        'forbidden',
        403,
      );
    }
    clearTimeout(pending.timer);
    this.pending.delete(body.id);
    if (body.ok) {
      pending.resolve(body.data);
      return;
    }
    if (body.status === 'deleted') {
      this.deletedTokens.add(pending.token);
      pending.reject(
        new RelayError(
          body.error || 'The host deleted this list.',
          'deleted',
          410,
        ),
      );
      return;
    }
    pending.reject(
      new RelayError(body.error || 'Could not update the list', 'offline', 503),
    );
  }

  addPresence(token: string, socketId: string, user: PresenceUser) {
    const room = this.presence.get(token) ?? new Map<string, PresenceUser>();
    room.set(socketId, user);
    this.presence.set(token, room);
  }

  leavePresence(socketId: string, token: string) {
    const room = this.presence.get(token);
    if (!room) return;
    room.delete(socketId);
    if (room.size === 0) this.presence.delete(token);
  }

  presenceUsers(token: string): PresenceUser[] {
    const unique = new Map<string, PresenceUser>();
    for (const user of this.presence.get(token)?.values() ?? []) {
      unique.set(user.id, user);
    }
    return [...unique.values()];
  }

  resetForTests() {
    for (const pending of this.pending.values()) {
      clearTimeout(pending.timer);
    }
    this.hostsByOwner.clear();
    this.hostsBySocket.clear();
    this.tokenOwner.clear();
    this.deletedTokens.clear();
    this.pending.clear();
    this.guestsByToken.clear();
    this.guestToken.clear();
    this.presence.clear();
  }

  private hostBySocket(socketId: string) {
    const ownerId = this.hostsBySocket.get(socketId);
    const host = ownerId ? this.hostsByOwner.get(ownerId) : undefined;
    if (!host) {
      throw new RelayError('Host is not connected', 'offline', 503);
    }
    return host;
  }

  private dropHostSocket(socketId: string, markOffline: boolean) {
    const ownerId = this.hostsBySocket.get(socketId);
    this.hostsBySocket.delete(socketId);
    if (!ownerId) return;
    const host = this.hostsByOwner.get(ownerId);
    if (!host || host.socketId !== socketId) return;
    if (markOffline) {
      host.socketId = null;
    }
  }
}
