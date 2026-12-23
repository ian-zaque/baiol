jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
}));

import {
  createHostItem,
  createHostList,
  deleteHostList,
  getHostList,
  isDeletedShareToken,
  listHostLists,
  loadHostState,
  resetHostStoreForTests,
  rotateHostShareToken,
  setStorageAdapter,
  updateHostItem,
  updateHostList,
  HOST_STORE_CORRUPT_KEY,
  HOST_STORE_KEY,
  HostStoreCorruptError,
  MAX_DELETED_TOKENS,
} from './local-store';

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    data,
    async getItem(key: string) {
      return data.get(key) ?? null;
    },
    async setItem(key: string, value: string) {
      data.set(key, value);
    },
  };
}

describe('host local store', () => {
  let storage: ReturnType<typeof memoryStorage>;

  beforeEach(async () => {
    storage = memoryStorage();
    setStorageAdapter(storage);
    await resetHostStoreForTests();
    setStorageAdapter(storage);
  });

  it('creates a list and auto-saves it', async () => {
    const list = await createHostList({ name: 'October groceries' });
    expect(list.name).toBe('October groceries');
    expect(list.shareToken).toBeTruthy();
    const raw = storage.data.get('baiol.owner.v1');
    expect(raw).toContain('October groceries');
    const loaded = await getHostList(list.id);
    expect(loaded.items).toEqual([]);
  });

  it('saves item changes immediately', async () => {
    const list = await createHostList({ name: 'Market' });
    const item = await createHostItem(list.id, {
      name: 'Milk',
      description: '',
      amount: '1 L',
      price: 4.5,
      grocery_type_code: 'dairy',
    });
    await updateHostItem(list.id, item.id, { checked: true, name: 'Milk' });
    const saved = await getHostList(list.id);
    expect(saved.items[0]?.checked).toBe(true);
    expect(saved.items[0]?.grocery_type?.code).toBe('dairy');
  });

  it('renames a list without a separate save step', async () => {
    const list = await createHostList({ name: 'Old' });
    await updateHostList(list.id, { name: 'New name' });
    const lists = await listHostLists();
    expect(lists[0]?.name).toBe('New name');
  });

  it('records deleted share tokens when a list is removed', async () => {
    const list = await createHostList({ name: 'Temp' });
    const token = list.shareToken!;
    await deleteHostList(list.id);
    expect(await listHostLists()).toEqual([]);
    expect(await isDeletedShareToken(token)).toBe(true);
  });

  it('marks the old token deleted when the share link is reset', async () => {
    const list = await createHostList({ name: 'Share me' });
    const oldToken = list.shareToken!;
    const rotated = await rotateHostShareToken(list.id);
    expect(rotated.shareToken).not.toBe(oldToken);
    expect(await isDeletedShareToken(oldToken)).toBe(true);
    const state = await loadHostState();
    expect(state.lists[0]?.shareToken).toBe(rotated.shareToken);
  });

  it('does not overwrite corrupt storage with an empty state', async () => {
    storage.data.set(HOST_STORE_KEY, '{not-json');
    await resetHostStoreForTests();
    setStorageAdapter(storage);
    await expect(loadHostState()).rejects.toBeInstanceOf(HostStoreCorruptError);
    expect(storage.data.get(HOST_STORE_KEY)).toBe('{not-json');
    expect(storage.data.get(HOST_STORE_CORRUPT_KEY)).toBe('{not-json');
  });

  it('caps stored deleted share tokens', async () => {
    const state = {
      ownerId: 'owner-1',
      ownerSecret: 'secret-1',
      lists: [
        {
          id: 'list-1',
          name: 'Market',
          description: '',
          currency: 'BRL',
          shareToken: 'live-token',
          created_at: '2026-01-01T00:00:00.000Z',
          updated_at: '2026-01-01T00:00:00.000Z',
          items: [],
        },
      ],
      deletedShareTokens: Array.from({ length: MAX_DELETED_TOKENS + 5 }, (_, i) => `old-${i}`),
    };
    storage.data.set(HOST_STORE_KEY, JSON.stringify(state));
    await resetHostStoreForTests();
    setStorageAdapter(storage);
    const loaded = await loadHostState();
    expect(loaded.deletedShareTokens).toHaveLength(MAX_DELETED_TOKENS);
    expect(loaded.deletedShareTokens[0]).toBe('old-5');
  });
});
