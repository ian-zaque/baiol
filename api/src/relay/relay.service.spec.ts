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
});
