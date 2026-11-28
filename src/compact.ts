/**
 * Compact / abbreviated number formatting using Nepali (Indian) scales.
 *
 * @example
 * formatCompactEnglish(150_000)        // "1.5L"
 * formatCompactEnglish(2_50_00_000)    // "2.5Cr"
 * formatCompactNepali(150_000)         // "१.५ लाख"
 * formatCompactNepali(2_50_00_000)     // "२.५ करोड"
 */

import { toDevanagariDigits } from "./digits.js";
import { roundPaisa } from "./round.js";
import { ensureFiniteNumber } from "./util.js";

/** Compact suffixes — English (Indian-system). */
const COMPACT_EN: ReadonlyArray<[number, string, string]> = [
  // [base, longSuffix, shortSuffix]
  [1e19, " mahashankh", "MS"],
  [1e17, " shankh", "S"],
  [1e15, " padma", "P"],
  [1e13, " neel", "N"],
  [1e11, " kharab", "Kh"],
  [1e9, " arab", "Ar"],
  [1e7, " crore", "Cr"],
  [1e5, " lakh", "L"],
  [1e3, " thousand", "K"],
];

/** Compact suffixes — Nepali Devanagari. */
const COMPACT_NE: ReadonlyArray<[number, string]> = [
  [1e19, " महाशंख"],
  [1e17, " शंख"],
  [1e15, " पद्म"],
  [1e13, " नील"],
  [1e11, " खर्ब"],
  [1e9, " अर्ब"],
  [1e7, " करोड"],
  [1e5, " लाख"],
  [1e3, " हजार"],
];

/** Options for compact formatters. */
export interface CompactOptions {
  /** Decimal places (default 1). */
  precision?: number;
  /** Use long form like `" lakh"` instead of `"L"` (English only). */
  long?: boolean;
}

/**
 * English compact format using Indian/Nepali scales.
 *
 * @example
 * formatCompactEnglish(1234)              // "1.2K"
 * formatCompactEnglish(125000)            // "1.3L"
 * formatCompactEnglish(2_50_00_000)       // "2.5Cr"
 * formatCompactEnglish(2_50_00_000, { long: true })  // "2.5 crore"
 * formatCompactEnglish(1234, { long: true })         // "1.2 thousand"
 */
export function formatCompactEnglish(value: number, options: CompactOptions = {}): string {
  const { precision = 1, long = false } = options;
  ensureFiniteNumber(value, "formatCompactEnglish");
  const sign = value < 0 ? "-" : "";
  const abs = Math.abs(value);
  for (const [base, longSfx, shortSfx] of COMPACT_EN) {
    if (abs >= base) {
      const rounded = roundPaisa(abs / base, "half-up", precision);
      return `${sign}${rounded}${long ? longSfx : shortSfx}`;
    }
  }
  return `${sign}${roundPaisa(abs, "half-up", precision)}`;
}

/**
 * Nepali Devanagari compact format with full Devanagari digits and scale words.
 *
 * @example
 * formatCompactNepali(1234)            // "१.२ हजार"
 * formatCompactNepali(125000)          // "१.३ लाख"
 * formatCompactNepali(2_50_00_000)     // "२.५ करोड"
 */
export function formatCompactNepali(value: number, options: CompactOptions = {}): string {
  const { precision = 1 } = options;
  ensureFiniteNumber(value, "formatCompactNepali");
  const sign = value < 0 ? "-" : "";
  const abs = Math.abs(value);
  for (const [base, suffix] of COMPACT_NE) {
    if (abs >= base) {
      const rounded = roundPaisa(abs / base, "half-up", precision);
      return `${sign}${toDevanagariDigits(rounded.toString())}${suffix}`;
    }
  }
  return `${sign}${toDevanagariDigits(roundPaisa(abs, "half-up", precision).toString())}`;
}
