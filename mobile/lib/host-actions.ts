import {
  createHostItem,
  createHostList,
  deleteHostItem,
  deleteHostList,
  getHostList,
  rotateHostShareToken,
  updateHostItem,
  updateHostList,
} from '@/lib/local-store';
import { broadcastHostList } from '@/lib/host-sync';
import { ItemValues } from '@/lib/types';

async function publish(listId: string) {
  const list = await getHostList(listId);
  await broadcastHostList(list);
  return list;
}

export async function hostCreateList(input: {
  name: string;
  description?: string;
  currency?: string | null;
}) {
  return createHostList(input);
}

export async function hostUpdateList(
  id: string,
  input: { name?: string; description?: string; currency?: string | null },
) {
  const list = await updateHostList(id, input);
  await broadcastHostList(list);
  return list;
}

export async function hostDeleteList(id: string) {
  await deleteHostList(id);
}

export async function hostRotateShare(id: string) {
  return rotateHostShareToken(id);
}

export async function hostCreateItem(listId: string, values: ItemValues) {
  await createHostItem(listId, values);
  return publish(listId);
}

export async function hostUpdateItem(
  listId: string,
  itemId: string,
  values: Partial<ItemValues> & { name: string },
) {
  await updateHostItem(listId, itemId, values);
  return publish(listId);
}

export async function hostDeleteItem(listId: string, itemId: string) {
  await deleteHostItem(listId, itemId);
  return publish(listId);
}
