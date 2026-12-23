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

export type CatalogLocale = 'en' | 'pt' | 'es';

export type CatalogPlaceholderSet = (typeof catalog.placeholders)['en'];

export type CatalogPlaceholders = typeof catalog.placeholders;

export const groceryTypes: GroceryType[] = catalog.groceryTypes.map((type) => ({
  id: type.code,
  code: type.code,
  name: type.name,
  sort_order: type.sort_order,
}));

export const groceryTypeCodes = groceryTypes.map((type) => type.code);

export const currencies: CatalogCurrency[] = catalog.currencies.map((currency) => ({
  ...currency,
  fractionDigits: currency.fractionDigits === 0 ? 0 : 2,
}));

export const placeholders: CatalogPlaceholders = catalog.placeholders;

export const DEFAULT_CURRENCY_CODE = 'BRL';

export function placeholdersFor(locale: CatalogLocale = 'en'): CatalogPlaceholderSet {
  return catalog.placeholders[locale] ?? catalog.placeholders.en;
}

export function groceryTypeByCode(code?: string | null): GroceryType | null {
  if (!code) return null;
  return groceryTypes.find((type) => type.code === code) ?? null;
}

export function isGroceryTypeCode(code?: string | null) {
  if (code == null || code === '') return true;
  return groceryTypeCodes.includes(code);
}

export function currencyCodes(): string[] {
  return currencies.map((currency) => currency.code);
}
