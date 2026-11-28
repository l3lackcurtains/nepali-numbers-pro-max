/**
 * Number grouping (a.k.a. comma formatting).
 *
 * The Nepali / Indian convention is **3-2-2-2…** from the right —
 * `1,23,45,67,890` not `1,234,567,890`. Western style (`123,456,789`) is
 * provided alongside for cases where the consumer wants a side-by-side
 * comparison.
 *
 * All functions are string-pure (no `Intl.NumberFormat` dependency) so they
 * behave identically across runtimes.
 *
 * String inputs are parsed as numeric literals: grouping separators are
 * stripped (`"1,23,456"` → `"1,23,456"`), exponent notation is expanded
 * (`"1e21"` → `"1,00,00,00,00,00,00,00,00,00,000"`), and anything that is
 * not a number raises a `TypeError`.
 *
 * @example
 * groupNepali(12345678)           // "1,23,45,678"
 * groupWestern(12345678)          // "12,345,678"
 * groupNepaliDevanagari(12345678) // "१,२३,४५,६७८"
 * groupNepali(123456.789)         // "1,23,456.789"
 */

import { expandExponential } from "./decimal.js";
import { toDevanagariDigits } from "./digits.js";

/** Options shared by both grouping styles. */
interface GroupOptions {
  /** Separator between digit groups (default `","`). */
  separator?: string;
  /** Decimal mark (default `"."`). */
  decimal?: string;
}

/** Matches a plain numeric literal (ASCII or Devanagari digits), signed and/or in exponent form. */
const NUMERIC_LITERAL_RE =
  /^[+-]?(?:[0-9०-९]+(?:\.[0-9०-९]*)?|\.[0-9०-९]+)(?:[eE][+-]?[0-9०-९]+)?$/;

/**
 * Normalise a numeric *string* input: drop grouping separators
 * (`1,23,456` → `123456`), expand exponent notation (`1e21` →
 * `1000000000000000000000`) and reject anything that is not a number.
 */
function normalizeNumericString(input: string): string {
  const cleaned = input.trim().replace(/[,\u060C_\s]/g, "");
  if (!NUMERIC_LITERAL_RE.test(cleaned)) {
    throw new TypeError(`grouping: expected a numeric string, got "${input}"`);
  }
  return expandExponential(cleaned);
}

/** Convert numeric input to its sign + integer + fraction string parts. */
function splitParts(
  n: number | bigint | string,
): { sign: string; intPart: string; fracPart: string } {
  if (typeof n === "bigint") {
    return n < 0n
      ? { sign: "-", intPart: (-n).toString(), fracPart: "" }
      : { sign: "", intPart: n.toString(), fracPart: "" };
  }
  if (typeof n === "number") {
    if (!Number.isFinite(n)) {
      throw new RangeError(`grouping: non-finite number ${n}`);
    }
    return splitNumericText(String(n));
  }
  return splitNumericText(normalizeNumericString(n));
}

/** Split an unsigned numeric literal into its integer + fraction parts. */
function splitNumericText(raw: string): { sign: string; intPart: string; fracPart: string } {
  const negative = raw.startsWith("-");
  const stripped = negative ? raw.slice(1) : raw.startsWith("+") ? raw.slice(1) : raw;
  // The sign is removed first so that exponent notation ("-1e21") expands.
  const expanded = expandExponential(stripped);
  const dotIdx = expanded.indexOf(".");
  if (dotIdx === -1) {
    return { sign: negative ? "-" : "", intPart: expanded, fracPart: "" };
  }
  return {
    sign: negative ? "-" : "",
    intPart: expanded.slice(0, dotIdx),
    fracPart: expanded.slice(dotIdx + 1),
  };
}

/**
 * Apply 3-2-2-2 grouping to a digit string `intPart` (no sign, no decimal).
 * Works for ASCII and Devanagari digits alike.
 */
function applyIndianGrouping(intPart: string, sep: string): string {
  if (intPart.length <= 3) return intPart;
  const groups: string[] = [];
  let end = intPart.length;
  groups.unshift(intPart.slice(end - 3));
  end -= 3;
  while (end > 0) {
    const take = end >= 2 ? 2 : 1;
    groups.unshift(intPart.slice(end - take, end));
    end -= take;
  }
  return groups.join(sep);
}

/** Apply 3-3-3 (Western) grouping to a digit string. */
function applyWesternGrouping(intPart: string, sep: string): string {
  if (intPart.length <= 3) return intPart;
  const groups: string[] = [];
  for (let i = intPart.length; i > 0; i -= 3) {
    groups.unshift(intPart.slice(Math.max(0, i - 3), i));
  }
  return groups.join(sep);
}

/**
 * Indian-style 3-2-2-2 grouping with ASCII digits. NPR/INR convention.
 *
 * @example
 * groupNepali(12345678)        // "1,23,45,678"
 * groupNepali(-1234.5)         // "-1,234.5"
 * groupNepali(0n)              // "0"
 */
export function groupNepali(
  n: number | bigint | string,
  options: GroupOptions = {},
): string {
  const sep = options.separator ?? ",";
  const dec = options.decimal ?? ".";
  const { sign, intPart, fracPart } = splitParts(n);
  const grouped = applyIndianGrouping(intPart, sep);
  return fracPart ? `${sign}${grouped}${dec}${fracPart}` : `${sign}${grouped}`;
}

/**
 * Indian-style grouping rendered in Devanagari digits (`१,२३,४५,६७८`).
 */
export function groupNepaliDevanagari(
  n: number | bigint | string,
  options: GroupOptions = {},
): string {
  return toDevanagariDigits(groupNepali(n, options));
}

/**
 * Western 3-3-3 grouping (`12,345,678`). Provided for completeness — most
 * Nepali contexts want `groupNepali` instead.
 */
export function groupWestern(
  n: number | bigint | string,
  options: GroupOptions = {},
): string {
  const sep = options.separator ?? ",";
  const dec = options.decimal ?? ".";
  const { sign, intPart, fracPart } = splitParts(n);
  const grouped = applyWesternGrouping(intPart, sep);
  return fracPart ? `${sign}${grouped}${dec}${fracPart}` : `${sign}${grouped}`;
}

/**
 * Side-by-side comparison helper — useful for invoices that show both
 * conventions, or for documentation.
 *
 * @example
 * compareGrouping(12345678)
 * // { nepali: "1,23,45,678", western: "12,345,678" }
 */
export function compareGrouping(n: number | bigint | string): {
  nepali: string;
  western: string;
} {
  return { nepali: groupNepali(n), western: groupWestern(n) };
}
