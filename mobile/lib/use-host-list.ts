import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { getHostList } from '@/lib/local-store';
import {
  hostPresenceFor,
  hostSelfId,
  subscribeHostPresence,
} from '@/lib/host-sync';
import { PresenceUser } from '@/lib/types';

export function useHostList(id?: string) {
  const listQuery = useQuery({
    queryKey: ['list', id],
    queryFn: () => getHostList(id!),
    enabled: Boolean(id),
  });
  const [presence, setPresence] = useState<PresenceUser[]>([]);
  const [selfId, setSelfId] = useState<string | null>(null);
  const token = listQuery.data?.shareToken;

  useEffect(() => {
    void hostSelfId().then(setSelfId);
  }, []);

  useEffect(() => {
    setPresence(hostPresenceFor(token));
    return subscribeHostPresence((nextToken, users) => {
      if (nextToken === token) setPresence(users);
    });
  }, [token]);

  return { listQuery, presence, selfId };
}
