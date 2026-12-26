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

/** Fallback snapshot used when offline before any live rates are cached. */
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

/** Safely evaluates simple + and - expressions (e.g. "45+18.5-3") without eval. */
export function evaluateAmountExpression(expr: string): number | null {
  const cleaned = expr.replace(/\s+/g, '');
  if (!cleaned) return null;

  // Match signed terms like "+45", "-18.5"
  const tokens = cleaned.match(/[+-]?[^+-]+/g);
  if (!tokens) return null;

  let total = 0;
  for (const token of tokens) {
    if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(token)) {
      // Allow trailing operator while user is still typing (e.g. "45+")
      if (token === '+' || token === '-') continue;
      return null;
    }
    const num = parseFloat(token);
    if (Number.isNaN(num)) return null;
    total += num;
  }

  return Number.isFinite(total) ? Math.max(0, total) : null;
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
  rates: Record<string, number>,
  feePercent = 0
): number | null {
  const parsed = evaluateAmountExpression(amountText);
  if (parsed === null) return null;
  const rate = getCrossRate(from, to, rates);
  if (rate === null) return null;
  const multiplier = feePercent > 0 ? Math.max(0, 1 - feePercent / 100) : 1;
  return parsed * rate * multiplier;
}

/** Formats amounts with smart decimal precision for sub-unit values (< 1). */
export function formatCurrencyAmount(value: number, maximumFractionDigits?: number): string {
  if (!Number.isFinite(value)) return '0.00';

  if (maximumFractionDigits !== undefined) {
    return value.toLocaleString('en-US', {
      minimumFractionDigits: maximumFractionDigits,
      maximumFractionDigits,
    });
  }

  const abs = Math.abs(value);
  if (abs > 0 && abs < 0.01) {
    return value.toLocaleString('en-US', {
      minimumFractionDigits: 4,
      maximumFractionDigits: 6,
    });
  }
  if (abs > 0 && abs < 1) {
    return value.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 4,
    });
  }

  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

const TIMEZONE_TO_CURRENCY: Record<string, string> = {
  'Africa/Addis_Ababa': 'ETB',
  'Africa/Cairo': 'EGP',
  'Africa/Johannesburg': 'ZAR',
  'Africa/Lagos': 'NGN',
  'Africa/Nairobi': 'KES',
  'America/New_York': 'USD',
  'America/Chicago': 'USD',
  'America/Denver': 'USD',
  'America/Los_Angeles': 'USD',
  'America/Toronto': 'CAD',
  'America/Vancouver': 'CAD',
  'America/Sao_Paulo': 'BRL',
  'America/Mexico_City': 'MXN',
  'Asia/Dubai': 'AED',
  'Asia/Riyadh': 'SAR',
  'Asia/Qatar': 'QAR',
  'Asia/Kuwait': 'KWD',
  'Asia/Muscat': 'OMR',
  'Asia/Bahrain': 'BHD',
  'Asia/Tokyo': 'JPY',
  'Asia/Seoul': 'KRW',
  'Asia/Shanghai': 'CNY',
  'Asia/Hong_Kong': 'HKD',
  'Asia/Singapore': 'SGD',
  'Asia/Kuala_Lumpur': 'MYR',
  'Asia/Kolkata': 'INR',
  'Asia/Calcutta': 'INR',
  'Asia/Karachi': 'PKR',
  'Asia/Jakarta': 'IDR',
  'Asia/Manila': 'PHP',
  'Asia/Bangkok': 'THB',
  'Australia/Sydney': 'AUD',
  'Australia/Melbourne': 'AUD',
  'Pacific/Auckland': 'NZD',
  'Europe/London': 'GBP',
  'Europe/Zurich': 'CHF',
  'Europe/Stockholm': 'SEK',
  'Europe/Oslo': 'NOK',
  'Europe/Copenhagen': 'DKK',
  'Europe/Warsaw': 'PLN',
  'Europe/Istanbul': 'TRY',
  'Europe/Paris': 'EUR',
  'Europe/Berlin': 'EUR',
  'Europe/Madrid': 'EUR',
  'Europe/Rome': 'EUR',
  'Europe/Amsterdam': 'EUR',
  'Europe/Brussels': 'EUR',
  'Europe/Vienna': 'EUR',
  'Europe/Dublin': 'EUR',
  'Europe/Lisbon': 'EUR',
  'Europe/Athens': 'EUR',
};

const REGION_TO_CURRENCY: Record<string, string> = {
  US: 'USD',
  GB: 'GBP',
  UK: 'GBP',
  ET: 'ETB',
  AE: 'AED',
  SA: 'SAR',
  JP: 'JPY',
  CN: 'CNY',
  IN: 'INR',
  CA: 'CAD',
  AU: 'AUD',
  CH: 'CHF',
  KR: 'KRW',
  SG: 'SGD',
  MY: 'MYR',
  TR: 'TRY',
  BR: 'BRL',
  MX: 'MXN',
  ZA: 'ZAR',
  NZ: 'NZD',
  HK: 'HKD',
  SE: 'SEK',
  NO: 'NOK',
  DK: 'DKK',
  PL: 'PLN',
  TH: 'THB',
  ID: 'IDR',
  PH: 'PHP',
  PK: 'PKR',
  EG: 'EGP',
  NG: 'NGN',
  KE: 'KES',
  QA: 'QAR',
  KW: 'KWD',
  OM: 'OMR',
  BH: 'BHD',
  DE: 'EUR',
  FR: 'EUR',
  ES: 'EUR',
  IT: 'EUR',
  NL: 'EUR',
  BE: 'EUR',
  AT: 'EUR',
  IE: 'EUR',
  PT: 'EUR',
  GR: 'EUR',
};

/** Detects the user's likely local currency from timezone/locale without GPS permissions. */
export function detectLocalCurrency(timeZone?: string, locale?: string): string {
  try {
    const resolved =
      typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions() : undefined;
    const tz = timeZone ?? resolved?.timeZone;
    if (tz && TIMEZONE_TO_CURRENCY[tz]) {
      return TIMEZONE_TO_CURRENCY[tz];
    }

    const loc =
      locale ??
      (typeof navigator !== 'undefined' ? navigator.language : undefined) ??
      resolved?.locale;
    if (loc) {
      const parts = loc.split(/[-_]/);
      const region = parts[parts.length - 1]?.toUpperCase();
      if (region && REGION_TO_CURRENCY[region]) {
        return REGION_TO_CURRENCY[region];
      }
    }
  } catch {
    // Fallback safely
  }
  return 'EUR';
}
