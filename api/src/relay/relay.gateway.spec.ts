import { RelayGateway } from './relay.gateway';
import { RelayService } from './relay.service';
import { HOST_PRESENCE_ID } from './relay.types';

function fakeSocket(id: string, auth: Record<string, string>) {
  return {
    id,
    handshake: { auth },
    data: {},
    emit: jest.fn(),
    disconnect: jest.fn(),
    join: jest.fn(),
    leave: jest.fn(),
  };
}

describe('RelayGateway', () => {
  let relay: RelayService;
  let gateway: RelayGateway;
  let emit: jest.Mock;

  beforeEach(() => {
    relay = new RelayService();
    gateway = new RelayGateway(relay);
    emit = jest.fn();
    gateway.server = {
      to: jest.fn(() => ({ emit })),
    } as never;
  });

  afterEach(() => {
    relay.resetForTests();
  });

  it('publishes a public host presence id', () => {
    const host = fakeSocket('sock-host', {
      role: 'host',
      ownerId: 'owner-secret-id',
      ownerSecret: 'secret',
    });
    gateway.handleConnection(host as never);
    gateway.registerLists(host as never, {
      lists: [{ listId: 'list-1', shareToken: 'tok-1' }],
    });
    expect(relay.presenceUsers('tok-1')[0]?.id).toBe(HOST_PRESENCE_ID);
    expect(relay.presenceUsers('tok-1')[0]?.id).not.toBe('owner-secret-id');
  });

  it('rejects a list snapshot for a token the host does not own', () => {
    const owner = fakeSocket('sock-host', {
      role: 'host',
      ownerId: 'owner-1',
      ownerSecret: 'secret',
    });
    const other = fakeSocket('sock-other', {
      role: 'host',
      ownerId: 'owner-2',
      ownerSecret: 'secret-2',
    });
    gateway.handleConnection(owner as never);
    gateway.registerLists(owner as never, {
      lists: [{ listId: 'list-1', shareToken: 'tok-1' }],
    });
    gateway.handleConnection(other as never);
    emit.mockClear();
    expect(
      gateway.listSnapshot(other as never, {
        token: 'tok-1',
        list: { name: 'fake' },
      }),
    ).toEqual({ ok: false });
    expect(emit).not.toHaveBeenCalled();
    expect(
      gateway.listSnapshot(owner as never, {
        token: 'tok-1',
        list: { name: 'Market' },
      }),
    ).toEqual({ ok: true });
    expect(emit).toHaveBeenCalledWith('list.updated', {
      token: 'tok-1',
      list: { name: 'Market' },
    });
  });

  it('clears host presence when the host deletes a token', () => {
    const host = fakeSocket('sock-host', {
      role: 'host',
      ownerId: 'owner-1',
      ownerSecret: 'secret',
    });
    gateway.handleConnection(host as never);
    gateway.registerLists(host as never, {
      lists: [{ listId: 'list-1', shareToken: 'tok-1' }],
    });
    gateway.announceDeleted(host as never, { tokens: ['tok-1'] });
    expect(relay.presenceUsers('tok-1')).toEqual([]);
    expect(relay.statusOf('tok-1')).toBe('deleted');
    expect(host.leave).toHaveBeenCalled();
  });
});
