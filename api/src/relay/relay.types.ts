export type ListStatus = 'online' | 'offline' | 'deleted';

export type RpcMethod =
  'getList' | 'updateList' | 'createItem' | 'updateItem' | 'deleteItem';

export type RpcRequest = {
  id: string;
  token: string;
  method: RpcMethod;
  payload?: unknown;
};

export type RpcResult = {
  id: string;
  ok: boolean;
  data?: unknown;
  error?: string;
  status?: ListStatus;
};

export type PresenceUser = {
  id: string;
  email: string;
  display_name: string;
};

export type RegisteredList = {
  listId: string;
  shareToken: string;
};

export const HOST_PRESENCE_ID = 'baiol-host';
export const MAX_HOST_LISTS = 100;
export const MAX_TOKEN_BATCH = 200;
export const MAX_LIST_ITEMS = 500;
