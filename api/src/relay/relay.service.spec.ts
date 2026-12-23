import { RelayError, RelayService } from './relay.service';

describe('RelayService', () => {
  let relay: RelayService;

  beforeEach(() => {
    relay = new RelayService();
  });

  afterEach(() => {
    relay.resetForTests();
  });

  it('reports online after the host registers a share token', () => {
    relay.registerHost('owner-1', 'secret', 'sock-host');
    relay.registerLists('sock-host', [
      { listId: 'list-1', shareToken: 'tok-1' },
    ]);
    expect(relay.statusOf('tok-1')).toBe('online');
  });

  it('reports offline when the host disconnects', () => {
    relay.registerHost('owner-1', 'secret', 'sock-host');
    relay.registerLists('sock-host', [
      { listId: 'list-1', shareToken: 'tok-1' },
    ]);
    relay.removeSocket('sock-host');
    expect(relay.statusOf('tok-1')).toBe('offline');
    expect(() => relay.beginRpc('tok-1', 'getList')).toThrow(RelayError);
    try {
      relay.beginRpc('tok-1', 'getList');
    } catch (error) {
      expect((error as RelayError).httpStatus).toBe(503);
      expect((error as RelayError).status).toBe('offline');
    }
  });

  it('reports deleted after the host announces a removed token', () => {
    relay.registerHost('owner-1', 'secret', 'sock-host');
    relay.registerLists('sock-host', [
      { listId: 'list-1', shareToken: 'tok-1' },
    ]);
    relay.announceDeleted('sock-host', ['tok-1']);
    expect(relay.statusOf('tok-1')).toBe('deleted');
    try {
      relay.beginRpc('tok-1', 'getList');
      throw new Error('expected deleted');
    } catch (error) {
      expect((error as RelayError).httpStatus).toBe(410);
      expect((error as RelayError).status).toBe('deleted');
    }
  });

  it('lets a reconnected host announce deleted tokens again', () => {
    relay.registerHost('owner-1', 'secret', 'sock-host');
    relay.registerLists('sock-host', [
      { listId: 'list-1', shareToken: 'tok-1' },
    ]);
    relay.announceDeleted('sock-host', ['tok-1']);
    relay.removeSocket('sock-host');
    relay.registerHost('owner-1', 'secret', 'sock-host-2');
    relay.announceDeleted('sock-host-2', ['tok-1']);
    expect(relay.statusOf('tok-1')).toBe('deleted');
  });

  it('rejects a second host that claims an existing owner id with another secret', () => {
    relay.registerHost('owner-1', 'secret', 'sock-host');
    relay.removeSocket('sock-host');
    expect(() =>
      relay.registerHost('owner-1', 'other-secret', 'sock-thief'),
    ).toThrow(RelayError);
    relay.registerHost('owner-1', 'secret', 'sock-host-2');
    expect(relay.isHostSocket('sock-host-2')).toBe(true);
  });

  it('keeps token ownership after the host disconnects', () => {
    relay.registerHost('owner-1', 'secret', 'sock-host');
    relay.registerLists('sock-host', [
      { listId: 'list-1', shareToken: 'tok-1' },
    ]);
    relay.removeSocket('sock-host');
    relay.registerHost('attacker', 'attacker-secret', 'sock-x');
    expect(
      relay.registerLists('sock-x', [{ listId: 'fake', shareToken: 'tok-1' }]),
    ).toEqual([]);
    expect(relay.statusOf('tok-1')).toBe('offline');
    relay.registerHost('owner-1', 'secret', 'sock-host-2');
    expect(
      relay.registerLists('sock-host-2', [
        { listId: 'list-1', shareToken: 'tok-1' },
      ]),
    ).toEqual(['tok-1']);
    expect(relay.statusOf('tok-1')).toBe('online');
    expect(relay.hostSocketFor('tok-1')).toBe('sock-host-2');
  });

  it('lets the original host restore a live list after a foreign delete on restart', () => {
    relay.registerHost('attacker', 'x', 'sock-x');
    expect(relay.announceDeleted('sock-x', ['tok-1'])).toEqual(['tok-1']);
    expect(relay.statusOf('tok-1')).toBe('deleted');
    relay.registerHost('owner-1', 'secret', 'sock-host');
    expect(
      relay.registerLists('sock-host', [
        { listId: 'list-1', shareToken: 'tok-1' },
      ]),
    ).toEqual(['tok-1']);
    expect(relay.statusOf('tok-1')).toBe('online');
  });

  it('refuses announceDeleted from a host that does not own the token', () => {
    relay.registerHost('owner-1', 'secret', 'sock-host');
    relay.registerLists('sock-host', [
      { listId: 'list-1', shareToken: 'tok-1' },
    ]);
    relay.removeSocket('sock-host');
    relay.registerHost('attacker', 'x', 'sock-x');
    expect(relay.announceDeleted('sock-x', ['tok-1'])).toEqual([]);
    expect(relay.statusOf('tok-1')).toBe('offline');
  });

  it('lets only the owning host answer a pending rpc', async () => {
    relay.registerHost('owner-1', 'secret', 'sock-host');
    relay.registerLists('sock-host', [
      { listId: 'list-1', shareToken: 'tok-1' },
    ]);
    relay.registerHost('owner-2', 'secret-2', 'sock-other');
    const pending = relay.beginRpc('tok-1', 'getList');
    expect(() =>
      relay.completeRpc('sock-other', {
        id: pending.request.id,
        ok: true,
        data: { name: 'fake' },
      }),
    ).toThrow(RelayError);
    relay.completeRpc('sock-host', {
      id: pending.request.id,
      ok: true,
      data: { name: 'Market' },
    });
    await expect(pending.result).resolves.toEqual({ name: 'Market' });
  });

  it('reports whether a host socket owns a token', () => {
    relay.registerHost('owner-1', 'secret', 'sock-host');
    relay.registerLists('sock-host', [
      { listId: 'list-1', shareToken: 'tok-1' },
    ]);
    relay.registerHost('owner-2', 'secret-2', 'sock-other');
    expect(relay.ownsToken('sock-host', 'tok-1')).toBe(true);
    expect(relay.ownsToken('sock-other', 'tok-1')).toBe(false);
  });
});
