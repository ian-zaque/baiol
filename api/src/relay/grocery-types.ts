import catalog from '../data/catalog.json';

export const GROCERY_TYPE_CODES: string[] = catalog.groceryTypes.map(
  (type) => type.code,
);

export function isGroceryTypeCode(code?: string | null) {
  if (code == null || code === '') return true;
  return GROCERY_TYPE_CODES.includes(code);
}
