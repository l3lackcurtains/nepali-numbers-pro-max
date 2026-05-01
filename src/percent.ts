/**
 * Percentage formatting and Nepali percentage words.
 *
 * @example
 * formatPercent(25)                // "25%"
 * formatPercent(25.5, { precision: 1 }) // "25.5%"
 * formatPercentDevanagari(25)      // "२५%"
 * percentToNepaliWords(25)         // "पच्चीस प्रतिशत"
 * percentToEnglishWords(25)        // "twenty-five percent"
 */

import { toDevanagariDigits } from "./digits.js";
import { roundPaisa } from "./round.js";
import { ensureFiniteNumber } from "./util.js";
import { toEnglishWordsNepaliSystem, toNepaliWords } from "./words.js";

/** Options for percentage formatters. */
export interface PercentOptions {
  /** Decimal precision (default 0). */
  precision?: number;
  /** Symbol to use (default `"%"`). */
  symbol?: string;
}

/** ASCII percentage formatter. */
export function formatPercent(value: number, options: PercentOptions = {}): string {
  const { precision = 0, symbol = "%" } = options;
  ensureFiniteNumber(value, "formatPercent");
  return `${roundPaisa(value, "half-up", precision)}${symbol}`;
}

/** Devanagari percentage formatter (digits in Devanagari, ASCII `%`). */
export function formatPercentDevanagari(value: number, options: PercentOptions = {}): string {
  return toDevanagariDigits(formatPercent(value, options));
}

/** Nepali words for a percentage value. */
export function percentToNepaliWords(value: number): string {
  ensureFiniteNumber(value, "percentToNepaliWords");
  if (!Number.isInteger(value)) {
    // For decimals, just spell digits + "दशमलव"-style — keep simple: integer part words + "ज्जीरो point" rare.
    // Nepali commonly says e.g. "पच्चीस दशमलव पाँच प्रतिशत".
    const intPart = Math.trunc(value);
    const decimals = String(value).split(".")[1]!;
    let out = `${toNepaliWords(intPart)} दशमलव`;
    for (const ch of decimals) {
      out += ` ${toNepaliWords(parseInt(ch, 10))}`;
    }
    return `${out} प्रतिशत`;
  }
  return `${toNepaliWords(value)} प्रतिशत`;
}

/** English (Indian-system) words for a percentage value. */
export function percentToEnglishWords(value: number): string {
  ensureFiniteNumber(value, "percentToEnglishWords");
  if (!Number.isInteger(value)) {
    const intPart = Math.trunc(value);
    const decimals = String(value).split(".")[1]!;
    let out = `${toEnglishWordsNepaliSystem(intPart)} point`;
    for (const ch of decimals) {
      out += ` ${toEnglishWordsNepaliSystem(parseInt(ch, 10))}`;
    }
    return `${out} percent`;
  }
  return `${toEnglishWordsNepaliSystem(value)} percent`;
}
