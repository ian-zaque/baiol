import catalog from '@/data/catalog.json';
import { GroceryType } from '@/lib/types';

export type CatalogCurrency = {
  code: string;
  name: string;
  symbol: string;
  decimal: string;
  thousands: string;
  fractionDigits: 0 | 2;
};

export type CatalogPlaceholders = typeof catalog.placeholders;

export const groceryTypes: GroceryType[] = catalog.groceryTypes.map((type) => ({
  id: type.code,
  code: type.code,
  name: type.name,
  sort_order: type.sort_order,
}));

export const currencies: CatalogCurrency[] = catalog.currencies.map((currency) => ({
  ...currency,
  fractionDigits: currency.fractionDigits === 0 ? 0 : 2,
}));

export const placeholders: CatalogPlaceholders = catalog.placeholders;

export const DEFAULT_CURRENCY_CODE = 'BRL';

export function groceryTypeByCode(code?: string | null): GroceryType | null {
  if (!code) return null;
  return groceryTypes.find((type) => type.code === code) ?? null;
}

export function currencyCodes(): string[] {
  return currencies.map((currency) => currency.code);
}
