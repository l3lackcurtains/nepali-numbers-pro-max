/**
 * Ordinals: `1st / 2nd / 3rd / …` and `पहिलो / दोस्रो / तेस्रो / …`.
 *
 * Nepali ordinals 1–10 are irregular (lookup table). 11+ falls back to
 * `<cardinal>औँ` ("eleventh" → `एघारौँ`; a cardinal ending in `र` contracts
 * to `रौँ`, so "twelfth" → `बाह्रौँ`).
 *
 * @example
 * toNepaliOrdinal(1)   // "पहिलो"
 * toNepaliOrdinal(11)  // "एघारौँ"
 * toEnglishOrdinal(21) // "21st"
 */

import { NEPALI_ORDINALS_LOW } from "./constants.js";
import { ensureFiniteNumber } from "./util.js";
import { toNepaliWords } from "./words.js";

/**
 * Nepali ordinal word. For 1–10 returns the irregular form; 11+ appends
 * `औँ` to the cardinal word.
 *
 * Cardinals ending in `र` take the contracted form `रौँ` instead of `रऔँ`
 * (एघार → एघारौँ, बाह्र → बाह्रौँ, हजार → हजारौँ).
 */
export function toNepaliOrdinal(n: number): string {
  ensureFiniteNumber(n, "toNepaliOrdinal");
  if (!Number.isInteger(n) || n < 1) {
    throw new RangeError(`toNepaliOrdinal: positive integer required, got ${n}`);
  }
  if (n <= 10) return NEPALI_ORDINALS_LOW[n]!;
  const cardinal = toNepaliWords(n);
  return cardinal.endsWith("र") ? `${cardinal}ौँ` : `${cardinal}औँ`;
}

/**
 * English ordinal suffix form (`1st`, `2nd`, `3rd`, `4th`, …).
 *
 * @example
 * toEnglishOrdinal(1)   // "1st"
 * toEnglishOrdinal(22)  // "22nd"
 * toEnglishOrdinal(113) // "113th"
 */
export function toEnglishOrdinal(n: number): string {
  ensureFiniteNumber(n, "toEnglishOrdinal");
  if (!Number.isInteger(n) || n < 0) {
    throw new RangeError(`toEnglishOrdinal: non-negative integer required, got ${n}`);
  }
  const lastTwo = n % 100;
  if (lastTwo >= 11 && lastTwo <= 13) return `${n}th`;
  switch (n % 10) {
    case 1: return `${n}st`;
    case 2: return `${n}nd`;
    case 3: return `${n}rd`;
    default: return `${n}th`;
  }
}
