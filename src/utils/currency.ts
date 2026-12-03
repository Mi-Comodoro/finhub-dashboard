/**
 * Currency utilities
 *
 * Currencies supported by the app: COP (primary), USD, EUR (future).
 * Extend the union and CURRENCY_CONFIG map when a new currency is added.
 */

export type Currency = 'COP' | 'USD' | 'EUR'

interface CurrencyConfig {
  locale: string
  label: string
  symbol: string
  /** Natural decimal places for this currency (COP has no cents in practice). */
  decimals: 0 | 2
}

const CURRENCY_CONFIG: Record<Currency, CurrencyConfig> = {
  COP: { locale: 'es-CO', label: 'Peso colombiano', symbol: '$', decimals: 2 },
  USD: { locale: 'en-US', label: 'Dólar estadounidense', symbol: '$', decimals: 2 },
  EUR: { locale: 'de-DE', label: 'Euro', symbol: '€', decimals: 2 }
}

// ─── Arithmetic helpers ───────────────────────────────────────────────────────

/**
 * Round to N decimal places using "round half away from zero": round(10.075, 2) → 10.08.
 * The decimal point is shifted on the decimal text because binary multiplication fails on half
 * cents (10.075 * 100 = 1007.4999999999999); 15 significant digits drop earlier arithmetic noise.
 */
export function round(value: number, decimals: number): number {
  if (!Number.isFinite(value)) return value
  const text = String(Number(Math.abs(value).toPrecision(15)))
  // Exponential notation: either negligible (1e-7) or too large to have decimals
  if (text.includes('e')) return Math.abs(value) < 1 ? 0 : value
  const rounded = Number(`${Math.round(Number(`${text}e${decimals}`))}e-${decimals}`)
  return rounded === 0 ? 0 : Math.sign(value) * rounded
}

/** Returns the natural decimal precision for a currency. */
export function getCurrencyDecimals(currency: Currency): number {
  return CURRENCY_CONFIG[currency].decimals
}

/**
 * Calculate `percent`% of `total`, rounded to the currency's natural precision.
 *   percentOf(5_000_000, 30, 'COP') → 1_500_000
 *   percentOf(1_200.50, 33.33, 'USD') → 400.09
 */
export function percentOf(total: number, percent: number, currency: Currency): number {
  return round((total * percent) / 100, CURRENCY_CONFIG[currency].decimals)
}

/**
 * Add two monetary amounts, rounded to currency precision.
 * Avoids accumulating floating-point error across multiple additions.
 */
export function addAmounts(a: number, b: number, currency: Currency): number {
  return round(a + b, CURRENCY_CONFIG[currency].decimals)
}

/** Subtract b from a, rounded to currency precision. */
export function subtractAmounts(a: number, b: number, currency: Currency): number {
  return round(a - b, CURRENCY_CONFIG[currency].decimals)
}

// ─── Formatting ──────────────────────────────────────────────────────────────

/**
 * Format a numeric amount as a currency string that always ends with the
 * currency code. Amounts are rounded (half away from zero) to the displayed decimals:
 *   COP → $ 1.250.000,00 COP
 *   USD → $1,250.00 USD
 *   EUR → 1.250,00 € EUR
 *
 * @param decimals - optional override for displayed decimal places
 */
/** Una moneda desconocida o vacía se formatea como COP */
export function formatCurrency(amount: number, currency?: string, decimals?: number): string {
  const known = currency as Currency | undefined
  const resolved: Currency = known && CURRENCY_CONFIG[known] ? known : 'COP'
  const { locale } = CURRENCY_CONFIG[resolved]
  const d = decimals ?? CURRENCY_CONFIG[resolved].decimals
  const formatted = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: resolved,
    minimumFractionDigits: d,
    maximumFractionDigits: d
  }).format(round(Number(amount) || 0, d))
  return `${formatted} ${resolved}`
}

/**
 * Format a plain number using the locale of the given currency
 * (no currency symbol, just correct thousand/decimal separators).
 *
 * @param decimals - optional override for displayed decimal places
 */
export function formatNumber(
  amount: number,
  currency: Currency = 'COP',
  decimals?: number
): string {
  const { locale } = CURRENCY_CONFIG[currency]
  const d = decimals ?? CURRENCY_CONFIG[currency].decimals
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: d,
    maximumFractionDigits: d
  }).format(amount)
}

/**
 * Compact numbers follow Spanish conventions whatever the currency: the interface is in Spanish, so the
 * decimal separator is a comma and units are "k" (miles) and "M" (millones). Intl gives the right unit
 * for each magnitude; note that in Spanish "B" is a billón (10^12), not a thousand million.
 */
const COMPACT_LOCALE = 'es-CO'
const compactFormatter = new Intl.NumberFormat(COMPACT_LOCALE, {
  notation: 'compact',
  compactDisplay: 'short',
  maximumFractionDigits: 2
})

/**
 * Format an amount in compact notation for tight spaces (chart axes, badges). Trailing zeros are dropped,
 * unlike formatCurrency, which always shows 2 decimals.
 *   COP 5_000_000 → "$5 M COP"
 *   COP 4_500_000 → "$4,5 M COP"
 *   COP   750_000 → "$750 k COP"
 *   COP     1_500 → "$1,5 k COP"
 *   COP     1_000 → "$1 k COP"
 */
export function formatCompactCurrency(amount: number, currency: Currency): string {
  const resolved: Currency = currency && CURRENCY_CONFIG[currency] ? currency : 'COP'
  const { symbol } = CURRENCY_CONFIG[resolved]
  const abs = Math.abs(amount)
  if (abs < 1_000) return formatCurrency(amount, resolved)
  const sign = amount < 0 ? '-' : ''
  // Intl writes "1,5 K" below 10 000 and "12,5 k" above: one lowercase form for both
  const compact = compactFormatter.format(round(abs, 2)).replace(/K$/, 'k')
  return `${sign}${symbol}${compact} ${resolved}`
}

/** Human-readable label for a currency code, e.g. "Peso colombiano". */
export function getCurrencyLabel(currency: Currency): string {
  return CURRENCY_CONFIG[currency].label
}

export function getPercentage(total: number, current: number) {
  if (total === 0) return 0
  return Math.round((current / total) * 100)
}
