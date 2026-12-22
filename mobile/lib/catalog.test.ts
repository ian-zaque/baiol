import catalog from '../data/catalog.json';
import { currencies, groceryTypeByCode, groceryTypes, placeholders } from './catalog';

describe('catalog json', () => {
  it('includes grocery types with unique codes', () => {
    const codes = catalog.groceryTypes.map((type) => type.code);
    expect(codes.length).toBeGreaterThan(0);
    expect(new Set(codes).size).toBe(codes.length);
    expect(groceryTypeByCode('dairy')?.name).toBe('Dairy');
    expect(groceryTypes[0]?.id).toBe(groceryTypes[0]?.code);
  });

  it('includes currencies and placeholders used by the UI', () => {
    expect(currencies.some((currency) => currency.code === 'BRL')).toBe(true);
    expect(placeholders.listName).toBeTruthy();
    expect(placeholders.itemAmount).toBeTruthy();
    expect(placeholders.emptyItems).toBeTruthy();
    expect(placeholders.guestOffline).toBeTruthy();
    expect(placeholders.guestDeleted).toBeTruthy();
  });
});
