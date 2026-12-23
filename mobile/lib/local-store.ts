import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  DEFAULT_CURRENCY_CODE,
  groceryTypeByCode,
  isGroceryTypeCode,
} from '@/lib/catalog';
import { ItemValues, PublicItem, PublicList } from '@/lib/types';

export const HOST_STORE_KEY = 'baiol.owner.v1';
export const HOST_STORE_CORRUPT_KEY = 'baiol.owner.v1.corrupt';
export const MAX_LIST_ITEMS = 500;
export const MAX_DELETED_TOKENS = 100;

export class HostStoreCorruptError extends Error {
  constructor() {
    super('Baiol could not read the lists saved on this device.');
    this.name = 'HostStoreCorruptError';
  }
}

export type StorageAdapter = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
};

export type HostItem = {
  id: string;
  name: string;
  description: string;
  amount: string;
  price: number;
  checked: boolean;
  grocery_type_code: string | null;
};

export type HostList = {
  id: string;
  name: string;
  description: string;
  currency: string;
  shareToken: string;
  created_at: string;
  updated_at: string;
  items: HostItem[];
};

export type HostState = {
  ownerId: string;
  ownerSecret: string;
  lists: HostList[];
  deletedShareTokens: string[];
};

type Listener = () => void;

let storage: StorageAdapter = AsyncStorage;
let memory: HostState | null = null;
let queue: Promise<unknown> = Promise.resolve();
const listeners = new Set<Listener>();

export function setStorageAdapter(adapter: StorageAdapter) {
  storage = adapter;
  memory = null;
}

export function subscribeHostStore(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function notify() {
  for (const listener of listeners) listener();
}

function withLock<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

function newId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function newToken() {
  return `${newId()}${newId()}`.replace(/-/g, '');
}

function nowIso() {
  return new Date().toISOString();
}

function emptyState(): HostState {
  return {
    ownerId: newId(),
    ownerSecret: newToken(),
    lists: [],
    deletedShareTokens: [],
  };
}

function normalizeItem(
  item: Partial<HostItem> & { name?: string },
  options?: { rejectUnknownType?: boolean },
): HostItem {
  const groceryType = item.grocery_type_code ?? null;
  if (options?.rejectUnknownType && !isGroceryTypeCode(groceryType)) {
    throw new Error('Unknown grocery type');
  }
  return {
    id: item.id || newId(),
    name: (item.name ?? '').trim(),
    description: item.description ?? '',
    amount: item.amount ?? '',
    price: Number(item.price ?? 0) || 0,
    checked: Boolean(item.checked),
    grocery_type_code: isGroceryTypeCode(groceryType) ? groceryType : null,
  };
}

function normalizeList(raw: unknown): HostList | null {
  if (!raw || typeof raw !== 'object') return null;
  const list = raw as Partial<HostList>;
  if (!list.id || !list.shareToken || typeof list.name !== 'string') return null;
  const items = Array.isArray(list.items)
    ? list.items
        .map((item) => normalizeItem(item ?? {}))
        .filter((item) => item.name)
        .slice(0, MAX_LIST_ITEMS)
    : [];
  return {
    id: String(list.id),
    name: list.name.trim() || 'List',
    description: typeof list.description === 'string' ? list.description : '',
    currency: resolveCurrency(list.currency),
    shareToken: String(list.shareToken),
    created_at: typeof list.created_at === 'string' ? list.created_at : nowIso(),
    updated_at: typeof list.updated_at === 'string' ? list.updated_at : nowIso(),
    items,
  };
}

function capDeletedTokens(tokens: string[]) {
  return uniqueTokens(tokens).slice(-MAX_DELETED_TOKENS);
}

async function readState(): Promise<HostState> {
  if (memory) return memory;
  const raw = await storage.getItem(HOST_STORE_KEY);
  if (!raw) {
    memory = emptyState();
    await storage.setItem(HOST_STORE_KEY, JSON.stringify(memory));
    return memory;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<HostState>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new HostStoreCorruptError();
    }
    if (parsed.lists != null && !Array.isArray(parsed.lists)) {
      throw new HostStoreCorruptError();
    }
    const lists = (parsed.lists ?? [])
      .map((entry) => normalizeList(entry))
      .filter((entry): entry is HostList => Boolean(entry));
    memory = {
      ownerId: parsed.ownerId || newId(),
      ownerSecret: parsed.ownerSecret || newToken(),
      lists,
      deletedShareTokens: capDeletedTokens(
        Array.isArray(parsed.deletedShareTokens) ? parsed.deletedShareTokens : [],
      ),
    };
    if (!parsed.ownerId || !parsed.ownerSecret) {
      await storage.setItem(HOST_STORE_KEY, JSON.stringify(memory));
    }
  } catch (error) {
    if (error instanceof HostStoreCorruptError) {
      await storage.setItem(HOST_STORE_CORRUPT_KEY, raw);
      throw error;
    }
    await storage.setItem(HOST_STORE_CORRUPT_KEY, raw);
    throw new HostStoreCorruptError();
  }
  return memory;
}

async function writeState(next: HostState) {
  memory = next;
  await storage.setItem(HOST_STORE_KEY, JSON.stringify(next));
  notify();
}

export function toPublicItem(item: HostItem): PublicItem {
  return {
    id: item.id,
    name: item.name,
    description: item.description,
    amount: item.amount,
    price: item.price,
    checked: item.checked,
    grocery_type: groceryTypeByCode(item.grocery_type_code),
  };
}

export function toPublicList(list: HostList): PublicList {
  return {
    id: list.id,
    name: list.name,
    description: list.description,
    currency: list.currency,
    items: list.items.map(toPublicItem),
    shareToken: list.shareToken,
    created_at: list.created_at,
    updated_at: list.updated_at,
    item_count: list.items.length,
  };
}

export async function loadHostState(): Promise<HostState> {
  return withLock(() => readState());
}

export async function listHostLists(): Promise<PublicList[]> {
  const state = await loadHostState();
  return state.lists.map(toPublicList);
}

export async function getHostList(id: string): Promise<PublicList> {
  const state = await loadHostState();
  const list = state.lists.find((entry) => entry.id === id);
  if (!list) throw new Error('List not found');
  return toPublicList(list);
}

export async function getHostListByToken(token: string): Promise<PublicList | null> {
  const state = await loadHostState();
  const list = state.lists.find((entry) => entry.shareToken === token);
  return list ? toPublicList(list) : null;
}

export async function isDeletedShareToken(token: string): Promise<boolean> {
  const state = await loadHostState();
  return state.deletedShareTokens.includes(token);
}

function resolveCurrency(value?: string | null) {
  const code = value?.trim().toUpperCase();
  return code || DEFAULT_CURRENCY_CODE;
}

export async function createHostList(input: {
  name: string;
  description?: string;
  currency?: string | null;
}): Promise<PublicList> {
  return withLock(async () => {
    const state = await readState();
    const stamp = nowIso();
    const list: HostList = {
      id: newId(),
      name: input.name.trim(),
      description: input.description?.trim() ?? '',
      currency: resolveCurrency(input.currency),
      shareToken: newToken(),
      created_at: stamp,
      updated_at: stamp,
      items: [],
    };
    if (!list.name) throw new Error('Name required');
    await writeState({ ...state, lists: [list, ...state.lists] });
    return toPublicList(list);
  });
}

export async function updateHostList(
  id: string,
  input: { name?: string; description?: string; currency?: string | null },
): Promise<PublicList> {
  return withLock(async () => {
    const state = await readState();
    const index = state.lists.findIndex((entry) => entry.id === id);
    if (index < 0) throw new Error('List not found');
    const current = state.lists[index];
    const next: HostList = {
      ...current,
      name: input.name !== undefined ? input.name.trim() : current.name,
      description:
        input.description !== undefined ? input.description.trim() : current.description,
      currency:
        input.currency !== undefined ? resolveCurrency(input.currency) : current.currency,
      updated_at: nowIso(),
    };
    if (!next.name) throw new Error('Name required');
    const lists = [...state.lists];
    lists[index] = next;
    await writeState({ ...state, lists });
    return toPublicList(next);
  });
}

export async function updateHostListByToken(
  token: string,
  input: { name?: string; description?: string },
): Promise<PublicList> {
  const state = await loadHostState();
  const list = state.lists.find((entry) => entry.shareToken === token);
  if (!list) throw new Error('List not found');
  return updateHostList(list.id, input);
}

export async function deleteHostList(id: string): Promise<void> {
  return withLock(async () => {
    const state = await readState();
    const list = state.lists.find((entry) => entry.id === id);
    if (!list) throw new Error('List not found');
    await writeState({
      ...state,
      lists: state.lists.filter((entry) => entry.id !== id),
      deletedShareTokens: capDeletedTokens([...state.deletedShareTokens, list.shareToken]),
    });
  });
}

export async function rotateHostShareToken(id: string): Promise<PublicList> {
  return withLock(async () => {
    const state = await readState();
    const index = state.lists.findIndex((entry) => entry.id === id);
    if (index < 0) throw new Error('List not found');
    const current = state.lists[index];
    const next: HostList = {
      ...current,
      shareToken: newToken(),
      updated_at: nowIso(),
    };
    const lists = [...state.lists];
    lists[index] = next;
    await writeState({
      ...state,
      lists,
      deletedShareTokens: capDeletedTokens([...state.deletedShareTokens, current.shareToken]),
    });
    return toPublicList(next);
  });
}

export async function createHostItem(listId: string, values: ItemValues): Promise<PublicItem> {
  return withLock(async () => {
    const state = await readState();
    const index = state.lists.findIndex((entry) => entry.id === listId);
    if (index < 0) throw new Error('List not found');
    const item = normalizeItem(
      {
        ...values,
        id: newId(),
        checked: values.checked ?? false,
      },
      { rejectUnknownType: true },
    );
    if (!item.name) throw new Error('Name required');
    const current = state.lists[index];
    if (current.items.length >= MAX_LIST_ITEMS) {
      throw new Error('This list already has the maximum number of items.');
    }
    const next: HostList = {
      ...current,
      items: [...current.items, item],
      updated_at: nowIso(),
    };
    const lists = [...state.lists];
    lists[index] = next;
    await writeState({ ...state, lists });
    return toPublicItem(item);
  });
}

export async function createHostItemByToken(
  token: string,
  values: ItemValues,
): Promise<PublicItem> {
  const list = await requireListByToken(token);
  return createHostItem(list.id, values);
}

export async function updateHostItem(
  listId: string,
  itemId: string,
  values: Partial<ItemValues>,
): Promise<PublicItem> {
  return withLock(async () => {
    const state = await readState();
    const listIndex = state.lists.findIndex((entry) => entry.id === listId);
    if (listIndex < 0) throw new Error('List not found');
    const current = state.lists[listIndex];
    const itemIndex = current.items.findIndex((entry) => entry.id === itemId);
    if (itemIndex < 0) throw new Error('Item not found');
    const previous = current.items[itemIndex];
    const item = normalizeItem(
      {
        ...previous,
        ...values,
        id: previous.id,
        name: values.name ?? previous.name,
      },
      { rejectUnknownType: true },
    );
    if (!item.name) throw new Error('Name required');
    const items = [...current.items];
    items[itemIndex] = item;
    const next: HostList = { ...current, items, updated_at: nowIso() };
    const lists = [...state.lists];
    lists[listIndex] = next;
    await writeState({ ...state, lists });
    return toPublicItem(item);
  });
}

export async function updateHostItemByToken(
  token: string,
  itemId: string,
  values: Partial<ItemValues>,
): Promise<PublicItem> {
  const list = await requireListByToken(token);
  return updateHostItem(list.id, itemId, values);
}

export async function deleteHostItem(listId: string, itemId: string): Promise<void> {
  return withLock(async () => {
    const state = await readState();
    const listIndex = state.lists.findIndex((entry) => entry.id === listId);
    if (listIndex < 0) throw new Error('List not found');
    const current = state.lists[listIndex];
    if (!current.items.some((entry) => entry.id === itemId)) {
      throw new Error('Item not found');
    }
    const next: HostList = {
      ...current,
      items: current.items.filter((entry) => entry.id !== itemId),
      updated_at: nowIso(),
    };
    const lists = [...state.lists];
    lists[listIndex] = next;
    await writeState({ ...state, lists });
  });
}

export async function deleteHostItemByToken(token: string, itemId: string): Promise<void> {
  const list = await requireListByToken(token);
  return deleteHostItem(list.id, itemId);
}

async function requireListByToken(token: string): Promise<HostList> {
  const state = await loadHostState();
  const list = state.lists.find((entry) => entry.shareToken === token);
  if (!list) throw new Error('List not found');
  return list;
}

function uniqueTokens(tokens: string[]) {
  return [...new Set(tokens.filter(Boolean))];
}

export async function resetHostStoreForTests() {
  memory = null;
  queue = Promise.resolve();
}
