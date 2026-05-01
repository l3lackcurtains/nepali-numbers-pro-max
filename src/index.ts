/**
 * `nepali-numbers-pro-max` — production-grade Nepali number / NPR currency
 * utility library, with a date-fns-style functional core and an immutable
 * `NepaliMoney` class for chained arithmetic.
 *
 * @packageDocumentation
 *
 * Three layers of API:
 *
 * 1. **Functional core** (lightweight, tree-shakeable):
 *    ```ts
 *    import {
 *      toDevanagariDigits, groupNepali, formatNPR,
 *      toNepaliWords, parseAmount,
 *    } from "nepali-numbers-pro-max";
 *
 *    toDevanagariDigits("1234");       // "१२३४"
 *    groupNepali(12345678);            // "1,23,45,678"
 *    formatNPR(1234.56);               // "Rs. 1,234.56"
 *    toNepaliWords(125_000_00);        // "एक करोड पच्चीस लाख"
 *    ```
 *
 * 2. **Object-oriented** (paisa-precise, chainable):
 *    ```ts
 *    import { NepaliMoney } from "nepali-numbers-pro-max";
 *    NepaliMoney.fromRupees(1000)
 *      .add(250)
 *      .multiply(1.13)
 *      .formatNPR();                   // "Rs. 1,412.50"
 *    ```
 *
 * 3. **Words ↔ number** (parsing both ways):
 *    ```ts
 *    parseNepaliWords("एक करोड पच्चीस लाख");   // 12500000n
 *    toNepaliCurrencyWords(1234.56);
 *    // "एक हजार दुई सय चौँतीस रुपैयाँ छपन्न पैसा मात्र"
 *    ```
 */

// ---------- Constants ----------
export {
  AND_EN,
  AND_NE,
  ASCII_DIGITS,
  DEVANAGARI_DIGITS,
  ENGLISH_ONES,
  ENGLISH_TENS,
  MATRA_NE,
  NEGATIVE_EN,
  NEGATIVE_NE,
  NEPALI_FRACTIONS_TABLE,
  NEPALI_HUNDRED,
  NEPALI_ONES,
  NEPALI_ORDINALS_LOW,
  ONLY_EN,
  PAISA_WORD_EN,
  PAISA_WORD_NE,
  RUPEE_WORD_EN,
  RUPEE_WORD_NE,
  SCALES,
} from "./constants.js";

// ---------- Digit conversion ----------
export {
  detectScript,
  isAllAsciiDigits,
  isAllDevanagariDigits,
  normalizeDigits,
  toAsciiChar,
  toAsciiDigits,
  toDevanagariChar,
  toDevanagariDigits,
} from "./digits.js";

// ---------- Grouping ----------
export {
  compareGrouping,
  groupNepali,
  groupNepaliDevanagari,
  groupWestern,
} from "./grouping.js";

// ---------- Rounding & paisa-safe arithmetic ----------
export {
  addAmount,
  divideAmount,
  multiplyAmount,
  paisaToRupee,
  roundPaisa,
  roundToScale,
  rupeeToPaisa,
  splitAmount,
  splitRupeePaisa,
  subtractAmount,
  toFixedAmount,
} from "./round.js";

// ---------- Currency formatting ----------
export {
  type FormatNprOptions,
  formatNPR,
  formatNPRAccounting,
  formatNPRCompact,
  formatNPRDevanagari,
  stripNprSymbol,
} from "./currency.js";

// ---------- Words generation ----------
export {
  toChequeStyleEnglish,
  toEnglishCurrencyWordsBare,
  toEnglishCurrencyWordsNepaliSystem,
  toEnglishCurrencyWordsWithoutOnly,
  toEnglishCurrencyWordsWithSymbol,
  toEnglishWordsNepaliSystem,
  toNepaliCurrencyWords,
  toNepaliCurrencyWordsBare,
  toNepaliCurrencyWordsWithoutMatra,
  toNepaliCurrencyWordsWithSymbol,
  toNepaliWords,
} from "./words.js";

// ---------- Parsing (words → number, string → amount) ----------
export {
  canonicalizeAmount,
  isValidAmount,
  isValidAsciiNumberString,
  isValidNepaliDigitString,
  parseAmount,
  parseEnglishCurrencyWordsNepaliSystem,
  parseEnglishWordsNepaliSystem,
  parseNepaliCurrencyWords,
  parseNepaliWords,
  safeParseAmount,
} from "./parse.js";

// ---------- Ordinals ----------
export { toEnglishOrdinal, toNepaliOrdinal } from "./ordinal.js";

// ---------- Fractions ----------
export {
  decimalToNepaliFraction,
  fractionToEnglishWords,
  fractionToNepaliWords,
} from "./fraction.js";

// ---------- Compact (1.2K / १.२ लाख) ----------
export {
  type CompactOptions,
  formatCompactEnglish,
  formatCompactNepali,
} from "./compact.js";

// ---------- Percentage ----------
export {
  type PercentOptions,
  formatPercent,
  formatPercentDevanagari,
  percentToEnglishWords,
  percentToNepaliWords,
} from "./percent.js";

// ---------- NepaliMoney class ----------
export { NepaliMoney } from "./money.js";

// ---------- Types ----------
export type {
  DigitScript,
  NprSymbol,
  NumberScale,
  ParsedAmount,
  RoundingMode,
  RupeePaisa,
} from "./types.js";
