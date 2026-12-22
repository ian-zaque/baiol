export type GroceryType = {
  id: string;
  code: string;
  name: string;
  sort_order: number;
};

export type PublicItem = {
  id: string;
  name: string;
  description: string;
  amount: string;
  price: number;
  checked?: boolean;
  grocery_type?: GroceryType | null;
};

export type PublicList = {
  id: string;
  name: string;
  description: string;
  currency?: string;
  items: PublicItem[];
  shareToken?: string;
  created_at: string;
  updated_at: string;
  item_count?: number;
};

export type PresenceUser = {
  id: string;
  email: string;
  display_name: string;
};

export type ListStatus = 'online' | 'offline' | 'deleted';

export type ItemValues = {
  name: string;
  description: string;
  amount: string;
  price: number;
  grocery_type_code: string | null;
  checked?: boolean;
};
