import catalog from '../data/catalog.json';
import {
  currencies,
  groceryTypeByCode,
  groceryTypes,
  placeholders,
  placeholdersFor,
} from './catalog';
import { applyLocale, t } from './i18n/translate';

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
    expect(placeholders.en.listName).toBeTruthy();
    expect(placeholders.en.itemAmount).toBeTruthy();
    expect(placeholders.en.emptyItems).toBeTruthy();
    expect(placeholders.en.guestOffline).toBeTruthy();
    expect(placeholders.en.guestDeleted).toBeTruthy();
    expect(placeholdersFor('pt').listName).toBe('Compras de outubro');
  });

  it('feeds UI placeholders from catalog.json', () => {
    applyLocale('en');
    expect(t('placeholderListName')).toBe(catalog.placeholders.en.listName);
    expect(t('placeholderItemAmount')).toBe(catalog.placeholders.en.itemAmount);
    applyLocale('pt');
    expect(t('placeholderListName')).toBe(catalog.placeholders.pt.listName);
    applyLocale('en');
  });
});
