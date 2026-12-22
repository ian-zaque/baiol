import { en, es, pt } from './messages';
import {
  applyLocale,
  currencyName,
  groceryTypeName,
  itemCountLabel,
  localeFromLanguageCode,
  t,
  translateError,
  translatePresenceName,
} from './translate';

describe('i18n catalogs', () => {
  afterEach(() => {
    applyLocale('en');
  });

  it('keeps Portuguese and Spanish keys aligned with English', () => {
    const keys = Object.keys(en).sort();
    expect(Object.keys(pt).sort()).toEqual(keys);
    expect(Object.keys(es).sort()).toEqual(keys);
  });

  it('maps device language codes to a supported locale', () => {
    expect(localeFromLanguageCode('pt-BR')).toBe('pt');
    expect(localeFromLanguageCode('es-MX')).toBe('es');
    expect(localeFromLanguageCode('en-US')).toBe('en');
    expect(localeFromLanguageCode('fr')).toBe('en');
  });

  it('translates strings and interpolates values', () => {
    applyLocale('pt');
    expect(t('yourLists')).toBe('Suas listas');
    expect(t('removeItemMessage', { name: 'Leite' })).toBe('Remover Leite desta lista?');
    expect(itemCountLabel(1)).toBe('1 item');
    expect(itemCountLabel(3)).toBe('3 itens');
    expect(groceryTypeName('dairy')).toBe('Laticínios');
    expect(currencyName('BRL')).toBe('Real brasileiro');
    expect(translateError('List not found')).toBe('Lista não encontrada');
    expect(translatePresenceName('Host')).toBe('Anfitrião');
    expect(translatePresenceName('Guest AB12')).toBe('Convidado AB12');
  });
});
