export interface CurrencyInfo {
  code: string;
  name: string;
  symbol: string;
  flag: string;
}

export const POPULAR_CURRENCIES = [
  'USD',
  'EUR',
  'GBP',
  'JPY',
  'AED',
  'CAD',
  'AUD',
  'CHF',
  'CNY',
  'INR',
];

export const CURRENCY_METADATA: Record<string, Omit<CurrencyInfo, 'code'>> = {
  USD: { name: 'US Dollar', symbol: '$', flag: '🇺🇸' },
  EUR: { name: 'Euro', symbol: '€', flag: '🇪🇺' },
  GBP: { name: 'British Pound', symbol: '£', flag: '🇬🇧' },
  JPY: { name: 'Japanese Yen', symbol: '¥', flag: '🇯🇵' },
  AED: { name: 'UAE Dirham', symbol: 'د.إ', flag: '🇦🇪' },
  AUD: { name: 'Australian Dollar', symbol: 'A$', flag: '🇦🇺' },
  CAD: { name: 'Canadian Dollar', symbol: 'C$', flag: '🇨🇦' },
  CHF: { name: 'Swiss Franc', symbol: 'CHF', flag: '🇨🇭' },
  CNY: { name: 'Chinese Yuan', symbol: '¥', flag: '🇨🇳' },
  INR: { name: 'Indian Rupee', symbol: '₹', flag: '🇮🇳' },
  SAR: { name: 'Saudi Riyal', symbol: '﷼', flag: '🇸🇦' },
  SGD: { name: 'Singapore Dollar', symbol: 'S$', flag: '🇸🇬' },
  MYR: { name: 'Malaysian Ringgit', symbol: 'RM', flag: '🇲🇾' },
  KRW: { name: 'South Korean Won', symbol: '₩', flag: '🇰🇷' },
  TRY: { name: 'Turkish Lira', symbol: '₺', flag: '🇹🇷' },
  BRL: { name: 'Brazilian Real', symbol: 'R$', flag: '🇧🇷' },
  MXN: { name: 'Mexican Peso', symbol: 'MX$', flag: '🇲🇽' },
  ZAR: { name: 'South African Rand', symbol: 'R', flag: '🇿🇦' },
  NZD: { name: 'New Zealand Dollar', symbol: 'NZ$', flag: '🇳🇿' },
  HKD: { name: 'Hong Kong Dollar', symbol: 'HK$', flag: '🇭🇰' },
  SEK: { name: 'Swedish Krona', symbol: 'kr', flag: '🇸🇪' },
  NOK: { name: 'Norwegian Krone', symbol: 'kr', flag: '🇳🇴' },
  DKK: { name: 'Danish Krone', symbol: 'kr', flag: '🇩🇰' },
  PLN: { name: 'Polish Zloty', symbol: 'zł', flag: '🇵🇱' },
  THB: { name: 'Thai Baht', symbol: '฿', flag: '🇹🇭' },
  IDR: { name: 'Indonesian Rupiah', symbol: 'Rp', flag: '🇮🇩' },
  PHP: { name: 'Philippine Peso', symbol: '₱', flag: '🇵🇭' },
  PKR: { name: 'Pakistani Rupee', symbol: '₨', flag: '🇵🇰' },
  EGP: { name: 'Egyptian Pound', symbol: 'E£', flag: '🇪🇬' },
  NGN: { name: 'Nigerian Naira', symbol: '₦', flag: '🇳🇬' },
  KES: { name: 'Kenyan Shilling', symbol: 'KSh', flag: '🇰🇪' },
  QAR: { name: 'Qatari Riyal', symbol: 'QR', flag: '🇶🇦' },
  KWD: { name: 'Kuwaiti Dinar', symbol: 'KD', flag: '🇰🇼' },
  OMR: { name: 'Omani Rial', symbol: 'OMR', flag: '🇴🇲' },
  BHD: { name: 'Bahraini Dinar', symbol: 'BD', flag: '🇧🇭' },
  ETB: { name: 'Ethiopian Birr', symbol: 'Br', flag: '🇪🇹' },
};

/** Fallback snapshot used when offline before live rates load. */
export const FALLBACK_RATES: Record<string, number> = {
  USD: 1,
  EUR: 0.92,
  GBP: 0.79,
  JPY: 154.5,
  AED: 3.6725,
  CAD: 1.39,
  AUD: 1.53,
  CHF: 0.88,
  CNY: 7.24,
  INR: 84.4,
  SAR: 3.75,
  SGD: 1.34,
  MYR: 4.46,
  KRW: 1395,
  TRY: 34.4,
};

export function getCurrencyInfo(code: string): CurrencyInfo {
  const upper = code.toUpperCase();
  const meta = CURRENCY_METADATA[upper];
  if (meta) {
    return { code: upper, ...meta };
  }
  return {
    code: upper,
    name: `${upper} Currency`,
    symbol: upper,
    flag: '🌐',
  };
}

export function getCrossRate(
  from: string,
  to: string,
  rates: Record<string, number>
): number | null {
  const fromRate = rates[from];
  const toRate = rates[to];
  if (!fromRate || !toRate) return null;
  return toRate / fromRate;
}

export function convertCurrency(
  amountText: string,
  from: string,
  to: string,
  rates: Record<string, number>
): number | null {
  const parsed = parseFloat(amountText);
  if (Number.isNaN(parsed)) return null;
  const rate = getCrossRate(from, to, rates);
  if (rate === null) return null;
  return parsed * rate;
}

export function formatCurrencyAmount(value: number, maximumFractionDigits = 2): string {
  if (!Number.isFinite(value)) return '0.00';
  return value.toLocaleString('en-US', {
    minimumFractionDigits: maximumFractionDigits,
    maximumFractionDigits,
  });
}
