import { QueryClient } from '@tanstack/react-query';
import { AppState, AppStateStatus } from 'react-native';
import { Socket } from 'socket.io-client';
import { isGroceryTypeCode } from '@/lib/catalog';
import { shouldHostConnect } from '@/lib/host-link';
import {
  createHostItemByToken,
  deleteHostItemByToken,
  getHostListByToken,
  isDeletedShareToken,
  loadHostState,
  subscribeHostStore,
  toPublicList,
  updateHostItemByToken,
  updateHostListByToken,
} from '@/lib/local-store';
import { connectHostSocket } from '@/lib/socket';
import { ItemValues, PresenceUser, PublicList } from '@/lib/types';

type RpcRequest = {
  id: string;
  token: string;
  method: 'getList' | 'updateList' | 'createItem' | 'updateItem' | 'deleteItem';
  payload?: Record<string, unknown>;
};

let socket: Socket | null = null;
let queryClient: QueryClient | null = null;
let started = false;
let appStateSub: { remove: () => void } | null = null;
let storeUnsub: (() => void) | null = null;
let retryTimer: ReturnType<typeof setInterval> | null = null;
let connecting = false;
const appliedMutations = new Map<string, number>();
const MUTATION_TTL_MS = 10 * 60 * 1000;
export const HOST_PRESENCE_ID = 'baiol-host';
const presenceListeners = new Set<(token: string, users: PresenceUser[]) => void>();
const presenceByToken = new Map<string, PresenceUser[]>();
const relayListeners = new Set<(connected: boolean) => void>();
let relayConnected = false;

export function bindHostQueryClient(client: QueryClient) {
  queryClient = client;
}

export function startHostSync() {
  if (started) return;
  started = true;
  storeUnsub = subscribeHostStore(() => {
    void refreshRegistrations();
    void queryClient?.invalidateQueries({ queryKey: ['lists'] });
    void queryClient?.invalidateQueries({ queryKey: ['list'] });
  });
  appStateSub = AppState.addEventListener('change', onAppState);
  if (shouldHostConnect(AppState.currentState)) {
    void connectHost();
  }
  retryTimer = setInterval(() => {
    if (!shouldHostConnect(AppState.currentState)) return;
    if (socket?.connected) return;
    void connectHost();
  }, 4000);
}

export function stopHostSync() {
  started = false;
  storeUnsub?.();
  storeUnsub = null;
  appStateSub?.remove();
  appStateSub = null;
  if (retryTimer) clearInterval(retryTimer);
  retryTimer = null;
  disconnectHost();
}

function onAppState(status: AppStateStatus) {
  if (!shouldHostConnect(status)) {
    disconnectHost();
    return;
  }
  void connectHost();
}

function setRelayConnected(connected: boolean) {
  if (relayConnected === connected) return;
  relayConnected = connected;
  for (const listener of relayListeners) listener(connected);
}

async function connectHost() {
  if (!started || !shouldHostConnect(AppState.currentState)) return;
  if (socket?.connected) {
    return;
  }
  if (socket) {
    socket.connect();
    return;
  }
  if (connecting) return;
  connecting = true;
  try {
    const state = await loadHostState();
    if (!started || socket || !shouldHostConnect(AppState.currentState)) return;
    const next = connectHostSocket({
      ownerId: state.ownerId,
      ownerSecret: state.ownerSecret,
    });
    socket = next;
    next.on('connect', () => setRelayConnected(true));
    next.on('ready', () => {
      setRelayConnected(true);
      void refreshRegistrations();
    });
    next.on('disconnect', () => setRelayConnected(false));
    next.on('connect_error', () => setRelayConnected(false));
    next.on('rpc', (request: RpcRequest) => {
      void handleRpc(request);
    });
    next.on('presence', (payload: { token?: string; users?: PresenceUser[] }) => {
      if (!payload.token) return;
      presenceByToken.set(payload.token, payload.users ?? []);
      for (const listener of presenceListeners) {
        listener(payload.token, payload.users ?? []);
      }
    });
    next.connect();
  } catch {
    setRelayConnected(false);
  } finally {
    connecting = false;
  }
}

function disconnectHost() {
  const current = socket;
  socket = null;
  setRelayConnected(false);
  if (!current) return;
  current.removeAllListeners();
  current.disconnect();
}

async function refreshRegistrations() {
  if (!socket?.connected) return;
  const state = await loadHostState();
  if (!socket?.connected) return;
  socket.emit('announceDeleted', { tokens: state.deletedShareTokens });
  socket.emit('registerLists', {
    lists: state.lists.map((list) => ({
      listId: list.id,
      shareToken: list.shareToken,
    })),
  });
  for (const list of state.lists) {
    socket.emit('list_snapshot', {
      token: list.shareToken,
      list: toPublicList(list),
    });
  }
}

async function handleRpc(request: RpcRequest) {
  if (!socket) return;
  try {
    const list = await applyRpc(request);
    socket.emit('rpc_result', { id: request.id, ok: true, data: list });
    if (list) {
      socket.emit('list_snapshot', { token: request.token, list });
      queryClient?.setQueryData(['list', list.id], list);
      void queryClient?.invalidateQueries({ queryKey: ['lists'] });
    }
  } catch (error) {
    const deleted = await isDeletedShareToken(request.token);
    socket.emit('rpc_result', {
      id: request.id,
      ok: false,
      error: (error as Error).message,
      status: deleted ? 'deleted' : undefined,
    });
  }
}

async function applyRpc(request: RpcRequest): Promise<PublicList> {
  const payload = request.payload ?? {};
  if (await isDeletedShareToken(request.token)) {
    throw new Error('The host deleted this list.');
  }
  if (request.method === 'getList') {
    const list = await getHostListByToken(request.token);
    if (!list) throw new Error('List not found');
    return list;
  }
  const mutationId = mutationKey(request.token, payload);
  if (mutationId && alreadyApplied(mutationId)) {
    const list = await getHostListByToken(request.token);
    if (!list) throw new Error('List not found');
    return list;
  }
  try {
    const list = await applyMutation(request, payload);
    if (mutationId) rememberMutation(mutationId);
    return list;
  } catch (error) {
    if (mutationId) appliedMutations.delete(mutationId);
    throw error;
  }
}

async function applyMutation(
  request: RpcRequest,
  payload: Record<string, unknown>,
): Promise<PublicList> {
  if (request.method === 'updateList') {
    return updateHostListByToken(request.token, {
      name: typeof payload.name === 'string' ? payload.name : undefined,
      description:
        typeof payload.description === 'string' ? payload.description : undefined,
    });
  }
  if (request.method === 'createItem') {
    await createHostItemByToken(request.token, itemValues(payload));
    const list = await getHostListByToken(request.token);
    if (!list) throw new Error('List not found');
    return list;
  }
  if (request.method === 'updateItem') {
    const itemId = String(payload.itemId ?? '');
    await updateHostItemByToken(request.token, itemId, itemPatch(payload));
    const list = await getHostListByToken(request.token);
    if (!list) throw new Error('List not found');
    return list;
  }
  if (request.method === 'deleteItem') {
    await deleteHostItemByToken(request.token, String(payload.itemId ?? ''));
    const list = await getHostListByToken(request.token);
    if (!list) throw new Error('List not found');
    return list;
  }
  throw new Error('Unknown request');
}

function mutationKey(token: string, payload: Record<string, unknown>) {
  return typeof payload.idempotencyKey === 'string' && payload.idempotencyKey.trim()
    ? `${token}:${payload.idempotencyKey.trim()}`
    : null;
}

function alreadyApplied(key: string) {
  pruneMutations();
  return appliedMutations.has(key);
}

function rememberMutation(key: string) {
  appliedMutations.set(key, Date.now());
}

function pruneMutations() {
  const cutoff = Date.now() - MUTATION_TTL_MS;
  for (const [key, at] of appliedMutations) {
    if (at < cutoff) appliedMutations.delete(key);
  }
}

function itemValues(payload: Record<string, unknown>): ItemValues {
  const name = typeof payload.name === 'string' ? payload.name : '';
  if (!name.trim()) {
    throw new Error('Name required');
  }
  return {
    name,
    description: typeof payload.description === 'string' ? payload.description : '',
    amount: typeof payload.amount === 'string' ? payload.amount : '',
    price: Number(payload.price ?? 0) || 0,
    grocery_type_code: groceryTypeCode(payload.grocery_type_code),
    checked: typeof payload.checked === 'boolean' ? payload.checked : undefined,
  };
}

function itemPatch(payload: Record<string, unknown>): Partial<ItemValues> {
  const patch: Partial<ItemValues> = {};
  if (typeof payload.name === 'string') patch.name = payload.name;
  if (typeof payload.description === 'string') patch.description = payload.description;
  if (typeof payload.amount === 'string') patch.amount = payload.amount;
  if (payload.price !== undefined) patch.price = Number(payload.price) || 0;
  if (payload.grocery_type_code === null || typeof payload.grocery_type_code === 'string') {
    patch.grocery_type_code = groceryTypeCode(payload.grocery_type_code);
  }
  if (typeof payload.checked === 'boolean') patch.checked = payload.checked;
  return patch;
}

export async function broadcastHostList(list: PublicList) {
  if (!socket?.connected || !list.shareToken) return;
  socket.emit('list_snapshot', { token: list.shareToken, list });
}

export function subscribeHostPresence(
  listener: (token: string, users: PresenceUser[]) => void,
) {
  presenceListeners.add(listener);
  return () => {
    presenceListeners.delete(listener);
  };
}

export function hostPresenceFor(token?: string) {
  if (!token) return [];
  return presenceByToken.get(token) ?? [];
}

function groceryTypeCode(value: unknown): string | null {
  if (value == null || value === '') return null;
  if (typeof value !== 'string' || !isGroceryTypeCode(value)) {
    throw new Error('Unknown grocery type');
  }
  return value;
}

export function hostSelfId() {
  return Promise.resolve(HOST_PRESENCE_ID);
}

export function hostRelayConnected() {
  return relayConnected;
}

export function subscribeHostRelay(listener: (connected: boolean) => void) {
  relayListeners.add(listener);
  listener(relayConnected);
  return () => {
    relayListeners.delete(listener);
  };
}
