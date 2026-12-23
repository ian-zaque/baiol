import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Socket } from 'socket.io-client';
import { api, SharedListError } from '@/lib/api';
import { getGuestIdentity } from '@/lib/guest';
import { connectGuestSocket } from '@/lib/socket';
import { ListStatus, PresenceUser, PublicList } from '@/lib/types';

export function useSharedList(token?: string) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<ListStatus>('offline');
  const [presence, setPresence] = useState<PresenceUser[]>([]);
  const [selfId, setSelfId] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<PublicList | undefined>(undefined);

  const listQuery = useQuery({
    queryKey: ['shared', token],
    enabled: Boolean(token),
    retry: false,
    queryFn: async () => {
      try {
        const list = await api.sharedList(token!);
        setStatus(list.status ?? 'online');
        setSnapshot(list);
        return list;
      } catch (error) {
        if (error instanceof SharedListError) {
          if (error.status === 'deleted' || error.status === 'offline') {
            setStatus(error.status);
            if (error.status === 'deleted') {
              setSnapshot(undefined);
            }
          }
        }
        throw error;
      }
    },
  });

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    let socket: Socket | undefined;

    const applyStatus = (next: ListStatus) => {
      setStatus(next);
      if (next === 'deleted') {
        setSnapshot(undefined);
        queryClient.removeQueries({ queryKey: ['shared', token] });
        return;
      }
      if (next === 'online') {
        void queryClient.invalidateQueries({ queryKey: ['shared', token] });
      }
    };

    void (async () => {
      const guest = await getGuestIdentity();
      if (cancelled) return;
      setSelfId(guest.guestId);
      socket = connectGuestSocket({
        shareToken: token,
        guestId: guest.guestId,
        displayName: guest.displayName,
      });
      socket.on('list.status', (payload: { token?: string; status?: ListStatus }) => {
        if (payload.token && payload.token !== token) return;
        if (payload.status) applyStatus(payload.status);
      });
      socket.on('list.updated', (payload: { token?: string; list?: PublicList }) => {
        if (payload.token && payload.token !== token) return;
        if (payload.list) {
          setSnapshot(payload.list);
          queryClient.setQueryData(['shared', token], {
            ...payload.list,
            status: 'online',
          });
          setStatus('online');
        } else {
          void queryClient.invalidateQueries({ queryKey: ['shared', token] });
        }
      });
      socket.on('presence', (payload: { token?: string; users?: PresenceUser[] }) => {
        if (payload.token && payload.token !== token) return;
        setPresence(payload.users ?? []);
      });
      socket.connect();
    })();

    return () => {
      cancelled = true;
      if (socket) {
        socket.removeAllListeners();
        socket.disconnect();
      }
    };
  }, [queryClient, token]);

  const list = status === 'deleted' ? undefined : (listQuery.data ?? snapshot);
  const displayStatus: ListStatus =
    status === 'deleted' ? 'deleted' : list && status === 'online' ? 'online' : status;

  return {
    listQuery: {
      isLoading: listQuery.isLoading && !snapshot,
      error: displayStatus === 'online' ? listQuery.error : null,
      data: list,
    },
    status: displayStatus,
    presence,
    selfId,
    canEdit: displayStatus === 'online',
  };
}
