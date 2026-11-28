/**
 * Fractions and common Nepali fraction words.
 *
 * @example
 * fractionToNepaliWords(1, 2)   // "आधा"
 * fractionToNepaliWords(3, 4)   // "तीन चौथाइ"
 * fractionToNepaliWords(7, 9)   // "सात भाग नौ"      (no special form, falls back)
 */

import { NEPALI_FRACTIONS_TABLE } from "./constants.js";
import { ensureFiniteNumber } from "./util.js";
import { toNepaliWords, toEnglishWordsNepaliSystem } from "./words.js";

/** Greatest common divisor of two non-negative integers. */
function gcd(a: number, b: number): number {
  let x = a;
  let y = b;
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x;
}

/**
 * Reduce `num/den` to its lowest terms. `2/4` and `1/2` are the same
 * fraction and must produce the same words.
 */
function reduceFraction(num: number, den: number): { num: number; den: number } {
  if (num === 0) return { num, den };
  const divisor = gcd(num, den);
  return divisor === 1 ? { num, den } : { num: num / divisor, den: den / divisor };
}

/**
 * Convert a fraction `num/den` to Nepali words.
 * Common forms (1/2 = आधा, 1/4 = एक चौथाइ, 3/4 = तीन चौथाइ, 1/3, 2/3) use
 * curated words; everything else falls back to `"<num> भाग <den>"`.
 *
 * The fraction is reduced first, so `2/4` is spelled like `1/2`.
 */
export function fractionToNepaliWords(num: number, den: number): string {
  ensureFiniteNumber(num, "fractionToNepaliWords");
  ensureFiniteNumber(den, "fractionToNepaliWords");
  if (!Number.isInteger(num) || !Number.isInteger(den)) {
    throw new RangeError("fractionToNepaliWords: integers required");
  }
  if (den === 0) throw new RangeError("fractionToNepaliWords: denominator is zero");

  const negative = (num < 0) !== (den < 0);
  const reduced = reduceFraction(Math.abs(num), Math.abs(den));
  const a = reduced.num;
  const b = reduced.den;
  const match = NEPALI_FRACTIONS_TABLE.find((f) => f.num === a && f.den === b);
  const body = match ? match.word : `${toNepaliWords(a)} भाग ${toNepaliWords(b)}`;
  return negative ? `ऋणात्मक ${body}` : body;
}

/**
 * Convert a fraction to English words ("three quarters", "two thirds", …)
 * with Indian-system fallback for unusual fractions.
 */
export function fractionToEnglishWords(num: number, den: number): string {
  ensureFiniteNumber(num, "fractionToEnglishWords");
  ensureFiniteNumber(den, "fractionToEnglishWords");
  if (!Number.isInteger(num) || !Number.isInteger(den)) {
    throw new RangeError("fractionToEnglishWords: integers required");
  }
  if (den === 0) throw new RangeError("fractionToEnglishWords: denominator is zero");
  const negative = (num < 0) !== (den < 0);
  const reduced = reduceFraction(Math.abs(num), Math.abs(den));
  const a = reduced.num;
  const b = reduced.den;
  const COMMON: Record<string, string> = {
    "1/2": "half",
    "1/3": "one third",
    "2/3": "two thirds",
    "1/4": "one quarter",
    "3/4": "three quarters",
  };
  const key = `${a}/${b}`;
  const body = COMMON[key] ?? `${toEnglishWordsNepaliSystem(a)} over ${toEnglishWordsNepaliSystem(b)}`;
  return negative ? `negative ${body}` : body;
}

/**
 * Convert a decimal value to its closest common Nepali fraction word, if any
 * matches within tolerance; otherwise returns `null`.
 *
 * Negative values keep their sign: `-0.5` → `"ऋणात्मक आधा"`.
 *
 * @example
 * decimalToNepaliFraction(0.5)    // "आधा"
 * decimalToNepaliFraction(0.75)   // "तीन चौथाइ"
 * decimalToNepaliFraction(0.42)   // null
 */
export function decimalToNepaliFraction(
  value: number,
  tolerance = 0.001,
): string | null {
  ensureFiniteNumber(value, "decimalToNepaliFraction");
  const magnitude = Math.abs(value);
  for (const f of NEPALI_FRACTIONS_TABLE) {
    if (Math.abs(magnitude - f.num / f.den) <= tolerance) {
      return value < 0 ? `ऋणात्मक ${f.word}` : f.word;
    }
  }
  return null;
}
