import { currencies, DEFAULT_CURRENCY_CODE, type CatalogCurrency } from '@/lib/catalog';

export type MoneyCurrency = CatalogCurrency;

export { DEFAULT_CURRENCY_CODE };

export const CURRENCIES: MoneyCurrency[] = currencies;

export const CURRENCY_CODES = CURRENCIES.map((currency) => currency.code);

export function currencyOf(code?: string | null): MoneyCurrency {
  const normalized = code?.trim().toUpperCase();
  return CURRENCIES.find((currency) => currency.code === normalized) ?? CURRENCIES[0];
}

function digitsOnly(value: string): string {
  const digits = value.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
  return (digits || '0').slice(0, 12);
}

function groupThousands(whole: string, separator: string): string {
  return whole.replace(/\B(?=(\d{3})+(?!\d))/g, separator);
}

/** Currency mask. With cents, 1234 becomes 12.34 in that currency's format. */
export function maskPrice(value: string, code?: string | null): string {
  const currency = currencyOf(code);
  const digits = digitsOnly(value);
  if (currency.fractionDigits === 0) {
    return `${currency.symbol} ${groupThousands(digits, currency.thousands)}`;
  }
  const padded = digits.padStart(currency.fractionDigits + 1, '0');
  const whole = groupThousands(padded.slice(0, -currency.fractionDigits), currency.thousands);
  const fraction = padded.slice(-currency.fractionDigits);
  return `${currency.symbol} ${whole}${currency.decimal}${fraction}`;
}

export function parsePrice(masked: string, code?: string | null): number {
  const currency = currencyOf(code);
  const amount = Number(digitsOnly(masked));
  if (!Number.isFinite(amount)) return 0;
  return amount / 10 ** currency.fractionDigits;
}

export function formatPrice(value: number, code?: string | null): string {
  const currency = currencyOf(code);
  const units = Math.round(Math.abs(Number(value) || 0) * 10 ** currency.fractionDigits);
  return maskPrice(String(units), currency.code);
}
