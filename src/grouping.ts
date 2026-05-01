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
 * @example
 * groupNepali(12345678)           // "1,23,45,678"
 * groupWestern(12345678)          // "12,345,678"
 * groupNepaliDevanagari(12345678) // "१,२३,४५,६७८"
 * groupNepali(123456.789)         // "1,23,456.789"
 */

import { toDevanagariDigits } from "./digits.js";

/** Options shared by both grouping styles. */
interface GroupOptions {
  /** Separator between digit groups (default `","`). */
  separator?: string;
  /** Decimal mark (default `"."`). */
  decimal?: string;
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
  const raw = typeof n === "number"
    ? Number.isFinite(n)
      ? n.toString()
      : (() => {
          throw new RangeError(`grouping: non-finite number ${n}`);
        })()
    : n.trim();
  const negative = raw.startsWith("-");
  const stripped = negative ? raw.slice(1) : raw.startsWith("+") ? raw.slice(1) : raw;
  const dotIdx = stripped.indexOf(".");
  if (dotIdx === -1) {
    return { sign: negative ? "-" : "", intPart: stripped, fracPart: "" };
  }
  return {
    sign: negative ? "-" : "",
    intPart: stripped.slice(0, dotIdx),
    fracPart: stripped.slice(dotIdx + 1),
  };
}

/** Apply 3-2-2-2 grouping to a digit string `intPart` (no sign, no decimal). */
function applyIndianGrouping(intPart: string, sep: string): string {
  if (intPart.length <= 3) return intPart;
  const last3 = intPart.slice(-3);
  const rest = intPart.slice(0, -3);
  // Group `rest` from the right in 2s.
  const groups: string[] = [];
  for (let i = rest.length; i > 0; i -= 2) {
    groups.unshift(rest.slice(Math.max(0, i - 2), i));
  }
  return groups.join(sep) + sep + last3;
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
