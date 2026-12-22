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
});
