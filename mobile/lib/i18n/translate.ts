import { en, es, messages, pt, type MessageKey } from '@/lib/i18n/messages';

export const LOCALES = ['en', 'pt', 'es'] as const;
export type Locale = (typeof LOCALES)[number];

export const LANGUAGE_STORE_KEY = 'baiol.language.v1';

export const LANGUAGE_OPTIONS: { locale: Locale; nativeName: string }[] = [
  { locale: 'en', nativeName: 'English' },
  { locale: 'pt', nativeName: 'Português' },
  { locale: 'es', nativeName: 'Español' },
];

const catalogs: Record<Locale, Record<MessageKey, string>> = { en, pt, es };

let currentLocale: Locale = 'en';

export function isLocale(value: string | null | undefined): value is Locale {
  return value === 'en' || value === 'pt' || value === 'es';
}

export function localeFromLanguageCode(code?: string | null): Locale {
  const normalized = code?.trim().toLowerCase() ?? '';
  if (normalized.startsWith('pt')) return 'pt';
  if (normalized.startsWith('es')) return 'es';
  return 'en';
}

export function getLocale(): Locale {
  return currentLocale;
}

export function applyLocale(locale: Locale) {
  currentLocale = locale;
}

export function t(key: MessageKey, vars?: Record<string, string | number>): string {
  const template = catalogs[currentLocale][key] ?? messages.en[key] ?? key;
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (_, name: string) =>
    vars[name] === undefined ? `{${name}}` : String(vars[name]),
  );
}

export function itemCountLabel(count: number): string {
  return t(count === 1 ? 'itemCountOne' : 'itemCountMany', { count });
}

export function groceryTypeName(code?: string | null, fallback?: string | null): string {
  if (!code) return fallback || t('noType');
  const key = `grocery.${code}` as MessageKey;
  if (key in en) return t(key);
  return fallback || t('noType');
}

export function currencyName(code: string, fallback?: string): string {
  const key = `currency.${code}` as MessageKey;
  if (key in en) return t(key);
  return fallback || code;
}

const ERROR_KEYS: Record<string, MessageKey> = {
  'List not found': 'errorListNotFound',
  'Item not found': 'errorItemNotFound',
  'Name required': 'errorNameRequired',
  'The host deleted this list.': 'errorHostDeleted',
  'The host is offline. Open Baiol on the host device.': 'errorHostOffline',
  'Unknown request': 'errorUnknownRequest',
  'Only the host can delete this list.': 'errorHostOnlyDelete',
  'Host credentials do not match': 'errorHostCredentials',
  'Only the host can answer list requests': 'errorHostOnlyAnswer',
};

export function translateError(message?: string | null): string {
  if (!message) return t('listCouldNotOpen');
  const mapped = ERROR_KEYS[message];
  if (mapped) return t(mapped);
  const failed = /^Request failed \((\d+)\)$/.exec(message);
  if (failed) return t('errorRequestFailed', { status: failed[1] });
  return message;
}

export function translatePresenceName(name: string): string {
  const trimmed = name.trim();
  if (trimmed === 'Host') return t('host');
  const guest = /^Guest\s+(.+)$/i.exec(trimmed);
  if (guest) return t('guestNamed', { code: guest[1] });
  return trimmed;
}
