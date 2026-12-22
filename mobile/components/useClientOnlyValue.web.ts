import { useSyncExternalStore } from 'react';

function subscribe() {
  return () => undefined;
}

// Server render uses `server`; the client snapshot uses `client`.
export function useClientOnlyValue<S, C>(server: S, client: C): S | C {
  return useSyncExternalStore(
    subscribe,
    () => client as S | C,
    () => server as S | C,
  );
}
