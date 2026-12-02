/**
 * Money helpers storing values strictly as integer paise (₹10.50 = 1050).
 * Uses Indian digit grouping (e.g. ₹1,23,456.50).
 */

export interface FormatPaiseOptions {
  currencySymbol?: string;
  showSign?: 'never' | 'always' | 'negativeOnly';
  compactDecimals?: boolean; // if true and .00, omit decimals; default false for clarity
}

const indianNumberFormatter = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const indianIntegerFormatter = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

export function formatPaise(paise: number, options: FormatPaiseOptions = {}): string {
  const {
    currencySymbol = '₹',
    showSign = 'negativeOnly',
    compactDecimals = false,
  } = options;

  const rounded = Math.round(paise);
  const isNegative = rounded < 0;
  const absRupees = Math.abs(rounded) / 100;

  let formattedNumber: string;
  if (compactDecimals && Math.abs(rounded) % 100 === 0) {
    formattedNumber = indianIntegerFormatter.format(absRupees);
  } else {
    formattedNumber = indianNumberFormatter.format(absRupees);
  }

  let sign = '';
  if (showSign === 'always') {
    if (rounded > 0) sign = '+';
    else if (rounded < 0) sign = '-';
  } else if (showSign === 'negativeOnly') {
    if (isNegative) sign = '-';
  }

  return `${sign}${currencySymbol}${formattedNumber}`;
}

export function paiseToRupeeInput(paise: number): string {
  const rounded = Math.round(paise);
  const abs = Math.abs(rounded);
  const rupees = Math.floor(abs / 100);
  const rem = abs % 100;
  const sign = rounded < 0 ? '-' : '';
  if (rem === 0) {
    return `${sign}${rupees}`;
  }
  return `${sign}${rupees}.${String(rem).padStart(2, '0')}`;
}

/**
 * Parses a user-entered rupee string (commas allowed) into integer paise.
 * Returns null if invalid or has more than 2 decimal places.
 */
export function parseRupeesToPaise(raw: string): number | null {
  const cleaned = raw.replace(/,/g, '').replace(/[₹$€£]/g, '').trim();
  if (!cleaned) return null;
  if (!/^-?\d+(\.\d{1,2})?$/.test(cleaned)) {
    return null;
  }
  const negative = cleaned.startsWith('-');
  const unsigned = negative ? cleaned.slice(1) : cleaned;
  const [wholePart, fracPart = ''] = unsigned.split('.');
  const wholePaise = Number(wholePart) * 100;
  const fracPaise = Number(fracPart.padEnd(2, '0'));
  if (!Number.isSafeInteger(wholePaise + fracPaise)) {
    return null;
  }
  const total = wholePaise + fracPaise;
  return negative ? (total === 0 ? 0 : -total) : total;
}
