/**
 * Constants: digit tables, scale ladder (लाख → महाशंख), and word lookups
 * for both Devanagari (Nepali) and Romanized (English) outputs.
 *
 * The scale ladder uses the **Indian numbering system** which Nepali shares —
 * comma grouping is **3-2-2-2…** from the right (e.g. `1,23,45,67,890`).
 *
 * Scales beyond कर्ब (kharab) are theoretical for everyday usage but supported
 * end-to-end by this library so calculations never silently truncate.
 */

import type { NumberScale } from "./types.js";

/** ASCII digits 0-9 → Devanagari digits ०-९ (U+0966 .. U+096F). */
export const DEVANAGARI_DIGITS: readonly string[] = [
  "०",
  "१",
  "२",
  "३",
  "४",
  "५",
  "६",
  "७",
  "८",
  "९",
];

/** ASCII digit characters as a string for fast `indexOf` checks. */
export const ASCII_DIGITS = "0123456789";

/** Indian/Nepali scale ladder, in ascending power. Used for grouping & words. */
export const SCALES: readonly NumberScale[] = [
  { power: 3, nameEn: "thousand", nameNe: "हजार" },
  { power: 5, nameEn: "lakh", nameNe: "लाख" },
  { power: 7, nameEn: "crore", nameNe: "करोड" },
  { power: 9, nameEn: "arab", nameNe: "अर्ब" },
  { power: 11, nameEn: "kharab", nameNe: "खर्ब" },
  { power: 13, nameEn: "neel", nameNe: "नील" },
  { power: 15, nameEn: "padma", nameNe: "पद्म" },
  { power: 17, nameEn: "shankh", nameNe: "शंख" },
  { power: 19, nameEn: "mahashankh", nameNe: "महाशंख" },
];

/**
 * Devanagari (Nepali) words for 0–99. Required because Nepali compounds for
 * 11–99 are mostly irregular and cannot be generated algorithmically.
 *
 * Source: Wikipedia "Numbers in Nepali language" + Pahilo Pahar standard.
 */
export const NEPALI_ONES: readonly string[] = [
  "शून्य", "एक", "दुई", "तीन", "चार", "पाँच", "छ", "सात", "आठ", "नौ",
  "दश", "एघार", "बाह्र", "तेह्र", "चौध", "पन्ध्र", "सोह्र", "सत्र", "अठार", "उन्नाइस",
  "बीस", "एक्काइस", "बाइस", "तेइस", "चौबीस", "पच्चीस", "छब्बीस", "सत्ताइस", "अठ्ठाइस", "उनन्तिस",
  "तीस", "एकतीस", "बत्तीस", "तेत्तीस", "चौँतीस", "पैँतीस", "छत्तीस", "सैँतीस", "अठतीस", "उनन्चालीस",
  "चालीस", "एकचालीस", "बयालीस", "त्रिचालीस", "चवालीस", "पैँतालीस", "छयालीस", "सतचालीस", "अठचालीस", "उनन्चास",
  "पचास", "एकाउन्न", "बाउन्न", "त्रिपन्न", "चवन्न", "पचपन्न", "छपन्न", "सन्ताउन्न", "अन्ठाउन्न", "उनन्साठी",
  "साठी", "एकसट्ठी", "बैसट्ठी", "त्रिसट्ठी", "चौंसट्ठी", "पैंसट्ठी", "छैसट्ठी", "सतसट्ठी", "अठसट्ठी", "उनन्सत्तरी",
  "सत्तरी", "एकहत्तर", "बहत्तर", "त्रिहत्तर", "चौहत्तर", "पचहत्तर", "छहत्तर", "सतहत्तर", "अठहत्तर", "उनासी",
  "असी", "एकासी", "बयासी", "त्रियासी", "चौरासी", "पचासी", "छयासी", "सतासी", "अठासी", "उनान्नब्बे",
  "नब्बे", "एकानब्बे", "बयानब्बे", "त्रियानब्बे", "चौरानब्बे", "पन्चानब्बे", "छयानब्बे", "सन्तानब्बे", "अन्ठानब्बे", "उनान्सय",
];

/** English (Roman) ones 0–19. */
export const ENGLISH_ONES: readonly string[] = [
  "zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine",
  "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen",
  "seventeen", "eighteen", "nineteen",
];

/** English tens 20, 30, ... 90. */
export const ENGLISH_TENS: readonly string[] = [
  "", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety",
];

/** Devanagari hundred. */
export const NEPALI_HUNDRED = "सय";

/** "Rupee" word in Devanagari and English. */
export const RUPEE_WORD_NE = "रुपैयाँ";
export const RUPEE_WORD_EN = "rupees";

/** "Paisa" word in Devanagari and English. */
export const PAISA_WORD_NE = "पैसा";
export const PAISA_WORD_EN = "paisa";

/** "matra" / "only" suffix (cheque-style). */
export const MATRA_NE = "मात्र";
export const ONLY_EN = "only";

/** Negative prefix words. */
export const NEGATIVE_NE = "ऋणात्मक";
export const NEGATIVE_EN = "negative";

/** Connector words used between scale segments when humanizing. */
export const AND_NE = "र";
export const AND_EN = "and";

/** Devanagari ordinals for 1–10 (irregular). 11+ falls back to "<N>औँ". */
export const NEPALI_ORDINALS_LOW: readonly string[] = [
  "", // 0 — undefined ordinal
  "पहिलो",
  "दोस्रो",
  "तेस्रो",
  "चौथो",
  "पाँचौँ",
  "छैटौँ",
  "सातौँ",
  "आठौँ",
  "नवौँ",
  "दशौँ",
];

/** Common Nepali fractions used by `fractionToWords` lookup. */
export const NEPALI_FRACTIONS_TABLE: ReadonlyArray<{
  num: number;
  den: number;
  word: string;
}> = [
  { num: 1, den: 2, word: "आधा" },
  { num: 1, den: 3, word: "एक तिहाइ" },
  { num: 2, den: 3, word: "दुई तिहाइ" },
  { num: 1, den: 4, word: "एक चौथाइ" },
  { num: 3, den: 4, word: "तीन चौथाइ" },
];
