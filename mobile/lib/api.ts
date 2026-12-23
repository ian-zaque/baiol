import { resolveApiUrl } from './api-url';
import { ItemValues, ListStatus, PresenceUser, PublicItem, PublicList } from './types';

const API_URL = resolveApiUrl(process.env.EXPO_PUBLIC_API_URL);

type ApiErrorBody = {
  message?: string | string[];
  error?: string;
  status?: ListStatus | 'forbidden';
};

export class SharedListError extends Error {
  constructor(
    message: string,
    readonly status: ListStatus | 'forbidden' | 'error',
    readonly httpStatus: number,
  ) {
    super(message);
  }
}

async function readError(response: Response): Promise<SharedListError> {
  let message = `Request failed (${response.status})`;
  let status: SharedListError['status'] = 'error';
  try {
    const body = (await response.json()) as ApiErrorBody;
    if (Array.isArray(body.message)) {
      message = body.message.join(', ');
    } else if (body.message) {
      message = body.message;
    } else if (body.error) {
      message = body.error;
    }
    if (body.status) status = body.status;
  } catch {
    // keep default message
  }
  if (response.status === 410) status = 'deleted';
  if (response.status === 503) status = 'offline';
  if (response.status === 403) status = 'forbidden';
  return new SharedListError(message, status, response.status);
}

function mutationKey() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set('Content-Type', 'application/json');
  headers.set('Accept', 'application/json');
  const method = (init.method ?? 'GET').toUpperCase();
  if (method !== 'GET' && method !== 'HEAD') {
    headers.set('Idempotency-Key', mutationKey());
  }
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers,
  });
  if (!response.ok) {
    throw await readError(response);
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

export type SharedListResponse = PublicList & { status: ListStatus };

export type ShareLink = {
  token: string;
  app_link: string;
  web_link: string;
};

export function shareLinksFor(token: string): ShareLink {
  const encoded = encodeURIComponent(token);
  return {
    token,
    app_link: `baiol://join/${encoded}`,
    web_link: `${API_URL}/join/${encoded}`,
  };
}

export const api = {
  url: API_URL,
  sharedStatus: (token: string) =>
    request<{ status: ListStatus }>(`/shared/${encodeURIComponent(token)}/status`),
  sharedList: (token: string) =>
    request<SharedListResponse>(`/shared/${encodeURIComponent(token)}`),
  updateSharedList: (token: string, body: { name?: string; description?: string }) =>
    request<PublicList>(`/shared/${encodeURIComponent(token)}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  createSharedItem: (token: string, body: ItemValues) =>
    request<PublicList>(`/shared/${encodeURIComponent(token)}/items`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateSharedItem: (token: string, itemId: string, body: Partial<ItemValues>) =>
    request<PublicList>(`/shared/${encodeURIComponent(token)}/items/${itemId}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  deleteSharedItem: (token: string, itemId: string) =>
    request<{ ok: boolean }>(
      `/shared/${encodeURIComponent(token)}/items/${itemId}`,
      { method: 'DELETE' },
    ),
};

export type { PresenceUser, PublicItem, PublicList };
