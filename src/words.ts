/**
 * Number → words generation in both Devanagari (Nepali) and English (Roman).
 *
 * Uses the **Indian numbering system** (lakh, crore, arab, …), shared by
 * Nepali. Supports values up to महाशंख (10²¹) via BigInt internally.
 *
 * Strict separation per user preference: **no `{ locale }` option bag**.
 * Function names carry the language: `*Nepali` / `*English…NepaliSystem`.
 *
 * @example
 * toNepaliWords(125_000_00)
 * // "एक करोड पच्चीस लाख"
 *
 * toEnglishWordsNepaliSystem(125_000_00)
 * // "one crore twenty-five lakh"
 *
 * toNepaliCurrencyWords(1234.56)
 * // "एक हजार दुई सय चौँतीस रुपैयाँ छपन्न पैसा मात्र"
 *
 * toEnglishCurrencyWordsNepaliSystem(1234.56)
 * // "one thousand two hundred thirty-four rupees fifty-six paisa only"
 */

import {
  ENGLISH_ONES,
  ENGLISH_TENS,
  MATRA_NE,
  NEGATIVE_EN,
  NEGATIVE_NE,
  NEPALI_HUNDRED,
  NEPALI_ONES,
  ONLY_EN,
  PAISA_WORD_EN,
  PAISA_WORD_NE,
  RUPEE_WORD_EN,
  RUPEE_WORD_NE,
  SCALES,
} from "./constants.js";
import { splitRupeePaisa } from "./round.js";
import type { NprSymbol } from "./types.js";
import { absBigInt, ensureFiniteNumber, splitIndianGroups } from "./util.js";

/** Default symbol for the *WithSymbol Nepali variant. */
const DEFAULT_NE_SYMBOL: NprSymbol = "रु.";
/** Default symbol for the *WithSymbol English variant. */
const DEFAULT_EN_SYMBOL: NprSymbol = "Rs.";

/**
 * Largest value the Indian scale ladder can spell out: 99 महाशंख … 99 हजार 999
 * (i.e. 10²¹ − 1). Anything larger needs a scale name this ladder does not
 * have, so it is rejected loudly instead of producing a broken sentence.
 */
const MAX_SPELLABLE = 999999999999999999999n;

/** Throw a descriptive error for values the scale ladder cannot represent. */
function assertSpellable(abs: bigint, fnName: string): void {
  if (abs > MAX_SPELLABLE) {
    throw new RangeError(
      `${fnName}: ${abs.toString()} is beyond the महाशंख scale ladder ` +
        `(maximum ${MAX_SPELLABLE.toString()})`,
    );
  }
}

// ---------- Nepali words ----------

/** Convert 0–99 to Nepali words via the lookup table. */
function neUnder100(n: number): string {
  if (n < 0 || n > 99 || !Number.isInteger(n)) {
    throw new RangeError(`neUnder100: out of range ${n}`);
  }
  return NEPALI_ONES[n]!;
}

/** Convert 0–999 to Nepali words. */
function neUnder1000(n: number): string {
  if (n < 0 || n > 999 || !Number.isInteger(n)) {
    throw new RangeError(`neUnder1000: out of range ${n}`);
  }
  if (n === 0) return "";
  if (n < 100) return neUnder100(n);
  const hundreds = Math.floor(n / 100);
  const rest = n % 100;
  const head = `${neUnder100(hundreds)} ${NEPALI_HUNDRED}`;
  return rest === 0 ? head : `${head} ${neUnder100(rest)}`;
}

/**
 * Convert any non-negative number / BigInt to Nepali words using the Indian
 * scale ladder (हजार, लाख, करोड, अर्ब, …, महाशंख).
 *
 * Negative inputs are prefixed with `"ऋणात्मक"`.
 */
export function toNepaliWords(value: number | bigint | string): string {
  if (typeof value === "number") ensureFiniteNumber(value, "toNepaliWords");
  const { abs, negative } = absBigInt(value);
  assertSpellable(abs, "toNepaliWords");
  if (abs === 0n) return NEPALI_ONES[0]!; // शून्य
  const { small, pairs } = splitIndianGroups(abs);
  const parts: string[] = [];
  for (let i = pairs.length - 1; i >= 0; i--) {
    const segment = pairs[i]!;
    if (segment === 0) continue;
    const scale = SCALES[i]!;
    parts.push(`${neUnder100(segment)} ${scale.nameNe}`);
  }
  if (small > 0) parts.push(neUnder1000(small));
  const body = parts.join(" ");
  return negative ? `${NEGATIVE_NE} ${body}` : body;
}

/**
 * Format an `amount` in NPR as full Nepali currency words.
 * Default style: `"<rupees> रुपैयाँ <paisa> पैसा मात्र"`.
 *
 * Variants: `toNepaliCurrencyWordsBare` (no rupaiyaa/paisa labels),
 *           `toNepaliCurrencyWordsWithoutMatra` (no `मात्र` suffix).
 */
export function toNepaliCurrencyWords(amount: number): string {
  const split = splitRupeePaisa(amount);
  return formatNeCurrencyWords(split, true, true);
}

/** Currency words without the trailing `मात्र` suffix. */
export function toNepaliCurrencyWordsWithoutMatra(amount: number): string {
  const split = splitRupeePaisa(amount);
  return formatNeCurrencyWords(split, true, false);
}

/** Currency words without the `रुपैयाँ` / `पैसा` labels — bare numerals only. */
export function toNepaliCurrencyWordsBare(amount: number): string {
  const split = splitRupeePaisa(amount);
  return formatNeCurrencyWords(split, false, false);
}

/**
 * Currency words prefixed with an NPR symbol (default `रु.`) — the canonical
 * cheque format used on Nepali invoices.
 *
 * @example
 * toNepaliCurrencyWordsWithSymbol(150000.50);
 * // "रु. एक लाख पचास हजार रुपैयाँ पचास पैसा मात्र"
 *
 * toNepaliCurrencyWordsWithSymbol(150000, "NPR");
 * // "NPR एक लाख पचास हजार रुपैयाँ मात्र"
 */
export function toNepaliCurrencyWordsWithSymbol(
  amount: number,
  symbol: NprSymbol | string = DEFAULT_NE_SYMBOL,
): string {
  return `${symbol} ${toNepaliCurrencyWords(amount)}`;
}

function formatNeCurrencyWords(
  split: ReturnType<typeof splitRupeePaisa>,
  withLabels: boolean,
  withMatra: boolean,
): string {
  const { rupee, paisa, negative } = split;
  const rupeeWords = toNepaliWords(rupee);
  const parts: string[] = [];
  parts.push(withLabels ? `${rupeeWords} ${RUPEE_WORD_NE}` : rupeeWords);
  if (paisa > 0) {
    const paisaWords = neUnder100(paisa);
    parts.push(withLabels ? `${paisaWords} ${PAISA_WORD_NE}` : paisaWords);
  }
  if (withMatra) parts.push(MATRA_NE);
  const body = parts.join(" ");
  return negative ? `${NEGATIVE_NE} ${body}` : body;
}

// ---------- English (Indian-system) words ----------

/** Convert 0–99 to English words. */
function enUnder100(n: number): string {
  if (n < 0 || n > 99 || !Number.isInteger(n)) {
    throw new RangeError(`enUnder100: out of range ${n}`);
  }
  if (n < 20) return ENGLISH_ONES[n]!;
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  return ones === 0
    ? ENGLISH_TENS[tens]!
    : `${ENGLISH_TENS[tens]!}-${ENGLISH_ONES[ones]!}`;
}

/** Convert 0–999 to English words. */
function enUnder1000(n: number): string {
  if (n < 0 || n > 999 || !Number.isInteger(n)) {
    throw new RangeError(`enUnder1000: out of range ${n}`);
  }
  if (n === 0) return "";
  if (n < 100) return enUnder100(n);
  const hundreds = Math.floor(n / 100);
  const rest = n % 100;
  const head = `${ENGLISH_ONES[hundreds]!} hundred`;
  return rest === 0 ? head : `${head} ${enUnder100(rest)}`;
}

/**
 * English words using the **Indian** scale ladder
 * (`thousand → lakh → crore → arab → kharab → neel → padma → shankh → mahashankh`).
 *
 * For Western-style English (`million`, `billion`), use a dedicated package —
 * this library is intentionally Nepali/Indian-focused.
 */
export function toEnglishWordsNepaliSystem(value: number | bigint | string): string {
  if (typeof value === "number") ensureFiniteNumber(value, "toEnglishWordsNepaliSystem");
  const { abs, negative } = absBigInt(value);
  assertSpellable(abs, "toEnglishWordsNepaliSystem");
  if (abs === 0n) return ENGLISH_ONES[0]!; // zero
  const { small, pairs } = splitIndianGroups(abs);
  const parts: string[] = [];
  for (let i = pairs.length - 1; i >= 0; i--) {
    const segment = pairs[i]!;
    if (segment === 0) continue;
    const scale = SCALES[i]!;
    parts.push(`${enUnder100(segment)} ${scale.nameEn}`);
  }
  if (small > 0) parts.push(enUnder1000(small));
  const body = parts.join(" ");
  return negative ? `${NEGATIVE_EN} ${body}` : body;
}

/**
 * English currency words using the Indian scale ladder. Cheque-style:
 * `"one thousand two hundred thirty-four rupees fifty-six paisa only"`.
 */
export function toEnglishCurrencyWordsNepaliSystem(amount: number): string {
  const split = splitRupeePaisa(amount);
  return formatEnCurrencyWords(split, true, true);
}

/** Like `toEnglishCurrencyWordsNepaliSystem` but without the trailing `"only"`. */
export function toEnglishCurrencyWordsWithoutOnly(amount: number): string {
  const split = splitRupeePaisa(amount);
  return formatEnCurrencyWords(split, true, false);
}

/** Bare currency words (no `"rupees"` / `"paisa"` labels). */
export function toEnglishCurrencyWordsBare(amount: number): string {
  const split = splitRupeePaisa(amount);
  return formatEnCurrencyWords(split, false, false);
}

/**
 * English currency words prefixed with an NPR symbol (default `Rs.`).
 *
 * @example
 * toEnglishCurrencyWordsWithSymbol(150000.50);
 * // "Rs. one lakh fifty thousand rupees fifty paisa only"
 *
 * toEnglishCurrencyWordsWithSymbol(150000, "NPR");
 * // "NPR one lakh fifty thousand rupees only"
 */
export function toEnglishCurrencyWordsWithSymbol(
  amount: number,
  symbol: NprSymbol | string = DEFAULT_EN_SYMBOL,
): string {
  return `${symbol} ${toEnglishCurrencyWordsNepaliSystem(amount)}`;
}

function formatEnCurrencyWords(
  split: ReturnType<typeof splitRupeePaisa>,
  withLabels: boolean,
  withOnly: boolean,
): string {
  const { rupee, paisa, negative } = split;
  const rupeeWords = toEnglishWordsNepaliSystem(rupee);
  const parts: string[] = [];
  parts.push(withLabels ? `${rupeeWords} ${RUPEE_WORD_EN}` : rupeeWords);
  if (paisa > 0) {
    const paisaWords = enUnder100(paisa);
    parts.push(withLabels ? `${paisaWords} ${PAISA_WORD_EN}` : paisaWords);
  }
  if (withOnly) parts.push(ONLY_EN);
  const body = parts.join(" ");
  return negative ? `${NEGATIVE_EN} ${body}` : body;
}

/**
 * Cheque-style English currency words — capitalized first letter, with `"Only"`.
 *
 * @example
 * toChequeStyleEnglish(1234.56)
 * // "One thousand two hundred thirty-four rupees fifty-six paisa Only"
 */
export function toChequeStyleEnglish(amount: number): string {
  const s = toEnglishCurrencyWordsNepaliSystem(amount);
  // Capitalize first letter and the leading "only" → "Only"
  const capped = s.charAt(0).toUpperCase() + s.slice(1);
  return capped.replace(/\bonly$/, "Only");
}
