/**
 * NPR currency formatting.
 *
 * Five canonical symbols are supported:
 *   `Rs.`  (most common, English contexts)
 *   `रु.`  (most common, Nepali contexts)
 *   `रू`   (alternate Devanagari)
 *   `₨`    (Unicode rupee sign U+20A8)
 *   `NPR`  (ISO-4217 currency code)
 *
 * Formatting always uses Indian-style 3-2-2 grouping. Decimals default to 2
 * (paisa) but can be 0 (whole rupees) or any other precision.
 *
 * @example
 * formatNPR(1234567.89)             // "Rs. 12,34,567.89"
 * formatNPRDevanagari(1234567.89)   // "रु. १२,३४,५६७.८९"
 * formatNPRAccounting(-500)         // "(Rs. 500.00)"
 */

import { formatDecimalParts, roundDecimalParts, toDecimalParts } from "./decimal.js";
import { toDevanagariDigits } from "./digits.js";
import { groupNepali } from "./grouping.js";
import { roundPaisa } from "./round.js";
import type { NprSymbol, RoundingMode } from "./types.js";
import { ensureFiniteNumber } from "./util.js";

/** Options for `formatNPR`. */
export interface FormatNprOptions {
  /** Symbol to use (default `"Rs."`). */
  symbol?: NprSymbol | string;
  /** Decimal precision (default 2). */
  precision?: number;
  /** Rounding mode used to coerce to `precision` (default `"half-up"`). */
  rounding?: RoundingMode;
  /** Where to place the symbol (default `"prefix"`). */
  symbolPosition?: "prefix" | "suffix";
  /** Spacing between symbol and number (default `" "`). */
  symbolSpacing?: string;
  /** Render digits in Devanagari script (default `false`). */
  devanagari?: boolean;
  /** Custom thousands separator (default `","`). */
  separator?: string;
  /** Custom decimal mark (default `"."`). */
  decimal?: string;
}

/**
 * Standard ASCII NPR formatter. Most invoices and emails want this.
 *
 * @example
 * formatNPR(1234567.89)                            // "Rs. 12,34,567.89"
 * formatNPR(1234567.89, { symbol: "NPR" })         // "NPR 12,34,567.89"
 * formatNPR(1234567.89, { precision: 0 })          // "Rs. 12,34,568"
 */
export function formatNPR(amount: number, options: FormatNprOptions = {}): string {
  const {
    symbol = "Rs.",
    precision = 2,
    rounding = "half-up",
    symbolPosition = "prefix",
    symbolSpacing = " ",
    devanagari = false,
    separator,
    decimal,
  } = options;
  ensureFiniteNumber(amount, "formatNPR");
  if (!Number.isInteger(precision) || precision < 0) {
    throw new RangeError(
      `formatNPR: precision must be a non-negative integer, got ${precision}`,
    );
  }
  const parts = roundDecimalParts(toDecimalParts(amount), precision, rounding);
  const fixedStr = formatDecimalParts({ ...parts, negative: false }, precision);
  const grouped = groupNepali(fixedStr, { separator, decimal });
  const digits = devanagari ? toDevanagariDigits(grouped) : grouped;
  const body = symbolPosition === "prefix"
    ? `${symbol}${symbolSpacing}${digits}`
    : `${digits}${symbolSpacing}${symbol}`;
  return parts.negative ? `-${body}` : body;
}

/**
 * Convenience: ASCII format with Devanagari digits and `रु.` symbol.
 *
 * @example
 * formatNPRDevanagari(1234567.89)   // "रु. १२,३४,५६७.८९"
 */
export function formatNPRDevanagari(
  amount: number,
  options: Omit<FormatNprOptions, "devanagari"> = {},
): string {
  return formatNPR(amount, { symbol: "रु.", ...options, devanagari: true });
}

/**
 * Accounting style — negatives wrapped in parentheses (no minus sign), as on
 * balance sheets.
 *
 * @example
 * formatNPRAccounting(-500)        // "(Rs. 500.00)"
 * formatNPRAccounting(500)         // "Rs. 500.00"
 */
export function formatNPRAccounting(
  amount: number,
  options: FormatNprOptions = {},
): string {
  ensureFiniteNumber(amount, "formatNPRAccounting");
  if (amount < 0) {
    const inner = formatNPR(Math.abs(amount), options);
    return `(${inner})`;
  }
  return formatNPR(amount, options);
}

/**
 * Compact NPR formatting — `Rs. 1.5L`, `Rs. 25Cr`, etc. See `formatCompactNepali`
 * for fully Nepali output, this is the English/short variant with NPR prefix.
 *
 * @example
 * formatNPRCompact(150000)                  // "Rs. 1.5L"
 * formatNPRCompact(25_00_00_000)            // "Rs. 25Cr"
 */
export function formatNPRCompact(
  amount: number,
  options: FormatNprOptions & { precision?: number } = {},
): string {
  const {
    symbol = "Rs.",
    symbolSpacing = " ",
    symbolPosition = "prefix",
    devanagari = false,
    precision = 1,
  } = options;
  ensureFiniteNumber(amount, "formatNPRCompact");
  const sign = amount < 0 ? "-" : "";
  const abs = Math.abs(amount);
  const SCALES_EN: ReadonlyArray<[number, string]> = [
    [1e19, "MS"], // mahashankh
    [1e17, "S"],  // shankh
    [1e15, "P"],  // padma
    [1e13, "N"],  // neel
    [1e11, "Kh"], // kharab
    [1e9, "Ar"],  // arab
    [1e7, "Cr"],  // crore
    [1e5, "L"],   // lakh
    [1e3, "K"],   // thousand
  ];
  let body: string | undefined;
  for (const [base, suffix] of SCALES_EN) {
    if (abs >= base) {
      body = `${roundPaisa(abs / base, "half-up", precision)}${suffix}`;
      break;
    }
  }
  if (body === undefined) {
    body = `${roundPaisa(abs, "half-up", precision)}`;
  }
  const digits = devanagari ? toDevanagariDigits(body) : body;
  const withSymbol = symbolPosition === "prefix"
    ? `${symbol}${symbolSpacing}${digits}`
    : `${digits}${symbolSpacing}${symbol}`;
  return `${sign}${withSymbol}`;
}

/**
 * Strip an NPR-style symbol (any of the supported presets) from a string.
 * Only standalone symbols are removed — text that merely contains the same
 * letters (`"Bars"`, `"रुपैयाँ"`) is left untouched.
 */
export function stripNprSymbol(s: string): string {
  return s
    .replace(/(?<![A-Za-z])Rs\.?(?![A-Za-z])/gi, "")
    .replace(/रु\.?(?![\u0900-\u0965\u0970-\u097F])/g, "")
    .replace(/रू\.?(?![\u0900-\u0965\u0970-\u097F])/g, "")
    .replace(/₨/g, "")
    .replace(/(?<![A-Za-z])NPR(?![A-Za-z])/gi, "")
    .trim();
}
