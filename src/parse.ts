/**
 * Parsing — both **words → number** (the inverse of `words.ts`) and **string
 * amount → numeric** (handles Devanagari, NPR symbols, and Indian grouping).
 *
 * @example
 * parseNepaliWords("एक करोड पच्चीस लाख")    // 12500000n
 * parseEnglishWordsNepaliSystem("one crore twenty-five lakh") // 12500000n
 * parseAmount("रु. १,२३,४५६.७८")
 * // { paisa: 12345678n, value: 123456.78, raw: "रु. १,२३,४५६.७८", negative: false }
 */

import {
  ENGLISH_ONES,
  ENGLISH_TENS,
  NEGATIVE_EN,
  NEGATIVE_NE,
  NEPALI_HUNDRED,
  NEPALI_ONES,
  PAISA_WORD_EN,
  PAISA_WORD_NE,
  RUPEE_WORD_EN,
  RUPEE_WORD_NE,
  SCALES,
} from "./constants.js";
import { stripNprSymbol } from "./currency.js";
import { detectScript, toAsciiDigits } from "./digits.js";
import type { ParsedAmount } from "./types.js";

// ---------- words → number ----------

/** Build lookup maps once, keyed by lowercase Nepali / English tokens. */
const NE_WORD_TO_VALUE: ReadonlyMap<string, bigint> = (() => {
  const m = new Map<string, bigint>();
  // 0–99
  NEPALI_ONES.forEach((w, i) => {
    if (w) m.set(w, BigInt(i));
  });
  // hundred — "सय" is the generated form, "सौ" the Sanskritic spelling
  m.set(NEPALI_HUNDRED, 100n);
  m.set("सौ", 100n);
  // scales
  for (const s of SCALES) {
    m.set(s.nameNe, 10n ** BigInt(s.power));
  }
  // "खरब" is a common alternative spelling of "खर्ब" (kharab)
  m.set("खरब", 10n ** 11n);
  return m;
})();

const EN_WORD_TO_VALUE: ReadonlyMap<string, bigint> = (() => {
  const m = new Map<string, bigint>();
  ENGLISH_ONES.forEach((w, i) => m.set(w, BigInt(i)));
  ENGLISH_TENS.forEach((w, i) => {
    if (w) m.set(w, BigInt(i * 10));
  });
  m.set("hundred", 100n);
  for (const s of SCALES) {
    m.set(s.nameEn, 10n ** BigInt(s.power));
  }
  return m;
})();

/**
 * Parse Nepali words into a BigInt value. Handles "र" connectors, leading
 * `ऋणात्मक` for negatives, embedded ASCII/Devanagari digits, and the rupaiyaa /
 * paisa / matra labels.
 *
 * Both spellings of hundred are accepted (`सय` and `सौ`), as is `खरब` for
 * `खर्ब` (kharab).
 *
 * Currency text is read at **whole-rupee** granularity: the paisa part is a
 * fraction of a rupee and cannot be represented by a BigInt rupee amount, so
 * parsing stops at the paisa label. Use `parseNepaliCurrencyWords` to get the
 * `{rupee, paisa}` split instead.
 *
 * @example
 * parseNepaliWords("एक करोड पच्चीस लाख")  // 12500000n
 * parseNepaliWords("दुई हजार एक सय पच्चीस") // 2125n
 * parseNepaliWords("एक सौ पच्चीस")        // 125n
 * parseNepaliWords("एक हजार रुपैयाँ पच्चीस पैसा मात्र") // 1000n
 */
export function parseNepaliWords(input: string): bigint {
  return parseWordsCore(input, NE_WORD_TO_VALUE, [NEGATIVE_NE], ["र"], RUPEE_WORD_NE);
}

/** Parse English (Indian-system) words into a BigInt value. */
export function parseEnglishWordsNepaliSystem(input: string): bigint {
  return parseWordsCore(
    input.toLowerCase(),
    EN_WORD_TO_VALUE,
    [NEGATIVE_EN],
    ["and"],
    RUPEE_WORD_EN,
  );
}

function parseWordsCore(
  input: string,
  table: ReadonlyMap<string, bigint>,
  negatives: string[],
  connectors: string[],
  rupeeWord: string,
): bigint {
  // Currency text ("… रुपैयाँ … पैसा मात्र") is read at whole-rupee
  // granularity: the paisa part is a fraction of a rupee and cannot be
  // represented by a BigInt rupee amount, so only the rupee part is read.
  const rupeeIdx = input.indexOf(rupeeWord);
  const source = rupeeIdx >= 0 ? input.slice(0, rupeeIdx) : input;
  // Tokenize on whitespace, hyphens, commas. Strip empty.
  const rawTokens = source
    .replace(/[,،।]/g, " ")
    .replace(/-/g, " ")
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(Boolean);
  if (rawTokens.length === 0) {
    throw new TypeError("parseWords: empty input");
  }

  let negative = false;
  // Strip leading negative marker if present.
  while (rawTokens.length > 0 && negatives.includes(rawTokens[0]!)) {
    negative = !negative;
    rawTokens.shift();
  }
  // Drop connectors and trailing labels (rupees/paisa/matra/only) — those are
  // for currency parsing; in plain word→number we ignore them gracefully.
  const ignore = new Set([
    ...connectors,
    "मात्र",
    "only",
    RUPEE_WORD_NE,
    RUPEE_WORD_EN,
    PAISA_WORD_NE,
    PAISA_WORD_EN,
  ]);

  // Indian-system parse: maintain `current` (segment so far) and `total`.
  // When we hit a scale word ≥ thousand, multiply current and add to total.
  // Hundred is multiplicative-within-segment.
  let total = 0n;
  let current = 0n;
  let any = false;

  for (const tok of rawTokens) {
    // A paisa label can only show up when the text has no rupee label; the
    // words before it are a paisa amount, which a rupee parser cannot
    // represent — stop there instead of reporting a wrong rupee value.
    if (tok === PAISA_WORD_NE || tok === PAISA_WORD_EN) {
      current = 0n;
      break;
    }
    if (ignore.has(tok)) continue;
    // Embedded numerals (e.g., "२५ लाख")
    if (/^[\d०-९]+$/.test(tok)) {
      current = current + BigInt(toAsciiDigits(tok));
      any = true;
      continue;
    }
    const val = table.get(tok);
    if (val === undefined) {
      throw new TypeError(`parseWords: unknown token "${tok}"`);
    }
    any = true;
    if (val === 100n) {
      current = (current === 0n ? 1n : current) * 100n;
    } else if (val >= 1000n) {
      const factor = current === 0n ? 1n : current;
      total += factor * val;
      current = 0n;
    } else {
      current += val;
    }
  }
  if (!any) throw new TypeError(`parseWords: no recognizable words in "${input}"`);
  total += current;
  return negative ? -total : total;
}

/**
 * Parse Nepali currency words into structured rupee + paisa.
 *
 * @example
 * parseNepaliCurrencyWords("एक हजार रुपैयाँ पच्चीस पैसा मात्र")
 * // { rupee: 1000n, paisa: 25, negative: false }
 */
export function parseNepaliCurrencyWords(input: string): {
  rupee: bigint;
  paisa: number;
  negative: boolean;
} {
  return parseCurrencyWordsCore(
    input,
    RUPEE_WORD_NE,
    PAISA_WORD_NE,
    NE_WORD_TO_VALUE,
    [NEGATIVE_NE],
    ["र"],
    "parseNepaliCurrencyWords",
  );
}

/** Parse English (Indian-system) currency words into structured rupee + paisa. */
export function parseEnglishCurrencyWordsNepaliSystem(input: string): {
  rupee: bigint;
  paisa: number;
  negative: boolean;
} {
  return parseCurrencyWordsCore(
    input.toLowerCase(),
    RUPEE_WORD_EN,
    PAISA_WORD_EN,
    EN_WORD_TO_VALUE,
    [NEGATIVE_EN],
    ["and"],
    "parseEnglishCurrencyWordsNepaliSystem",
  );
}

function parseCurrencyWordsCore(
  input: string,
  rupeeWord: string,
  paisaWord: string,
  table: ReadonlyMap<string, bigint>,
  negatives: string[],
  connectors: string[],
  fnName: string,
): { rupee: bigint; paisa: number; negative: boolean } {
  const rupeeIdx = input.indexOf(rupeeWord);
  const paisaIdx = input.indexOf(paisaWord);

  if (rupeeIdx === -1 && paisaIdx === -1) {
    // No labels — treat whole input as rupees.
    const r = parseWordsCore(input, table, negatives, connectors, rupeeWord);
    return { rupee: r < 0n ? -r : r, paisa: 0, negative: r < 0n };
  }

  let rupeePart = "";
  let paisaPart = "";
  if (rupeeIdx >= 0 && paisaIdx >= 0) {
    rupeePart = input.slice(0, rupeeIdx);
    paisaPart = input.slice(rupeeIdx + rupeeWord.length, paisaIdx);
  } else if (rupeeIdx >= 0) {
    rupeePart = input.slice(0, rupeeIdx);
  } else {
    paisaPart = input.slice(0, paisaIdx);
  }

  const rupeeVal = rupeePart.trim()
    ? parseWordsCore(rupeePart, table, negatives, connectors, rupeeWord)
    : 0n;
  const paisaVal = paisaPart.trim()
    ? parseWordsCore(paisaPart, table, negatives, connectors, paisaWord)
    : 0n;

  const negative = rupeeVal < 0n || paisaVal < 0n;
  const paisaMagnitude = paisaVal < 0n ? -paisaVal : paisaVal;
  if (paisaMagnitude > 99n) {
    throw new RangeError(
      `${fnName}: paisa must be between 0 and 99, got ${paisaMagnitude.toString()}`,
    );
  }
  return {
    rupee: rupeeVal < 0n ? -rupeeVal : rupeeVal,
    paisa: Number(paisaMagnitude),
    negative,
  };
}

// ---------- string amount → numeric ----------

/**
 * Parse a possibly-formatted amount string (Devanagari, ASCII, with NPR
 * symbol, Indian commas) into structured paisa-precision data.
 *
 * @example
 * parseAmount("Rs. 1,23,456.78")
 * // { paisa: 12345678n, value: 123456.78, raw: "Rs. 1,23,456.78", negative: false }
 *
 * parseAmount("रु. १२,३४,५६७.८९")
 * // { paisa: 123456789n, value: 1234567.89, raw: "रु. १२,३४,५६७.८९", negative: false }
 */
export function parseAmount(raw: string): ParsedAmount {
  const original = raw;
  if (typeof raw !== "string") {
    throw new TypeError("parseAmount: expected a string");
  }
  let s = raw.trim();
  if (s.length === 0) throw new TypeError("parseAmount: empty input");

  // Strip currency symbols.
  s = stripNprSymbol(s);
  // Convert Devanagari digits.
  s = toAsciiDigits(s);
  // Strip Indian commas / Devanagari punctuation.
  s = s.replace(/[,_\s।]/g, "");

  let negative = false;
  if (s.startsWith("(") && s.endsWith(")")) {
    negative = true;
    s = s.slice(1, -1).trim();
  }
  if (s.startsWith("-")) {
    // A minus sign always means "negative" — it must not cancel out the
    // accounting-style parentheses of "(-100)".
    negative = true;
    s = s.slice(1);
  } else if (s.startsWith("+")) {
    s = s.slice(1);
  }

  if (!/^\d+(\.\d+)?$/.test(s)) {
    throw new TypeError(`parseAmount: cannot parse "${original}"`);
  }

  const dotIdx = s.indexOf(".");
  let intPart: string;
  let fracPart: string;
  if (dotIdx === -1) {
    intPart = s;
    fracPart = "";
  } else {
    intPart = s.slice(0, dotIdx);
    fracPart = s.slice(dotIdx + 1);
  }

  // Round paisa to 2 decimal places (Nepali convention).
  let paisaStr: string;
  if (fracPart.length === 0) paisaStr = "00";
  else if (fracPart.length === 1) paisaStr = `${fracPart}0`;
  else if (fracPart.length === 2) paisaStr = fracPart;
  else {
    // Round half-up.
    const head = fracPart.slice(0, 2);
    const next = fracPart.charCodeAt(2) - 48;
    paisaStr = next >= 5
      ? (parseInt(head, 10) + 1).toString().padStart(2, "0")
      : head;
    if (paisaStr.length === 3) {
      // Carry to rupee
      paisaStr = "00";
      intPart = (BigInt(intPart) + 1n).toString();
    }
  }

  const paisa = BigInt(intPart) * 100n + BigInt(paisaStr);
  const signedPaisa = negative ? -paisa : paisa;
  return {
    paisa: signedPaisa,
    value: Number(signedPaisa) / 100,
    raw: original,
    negative,
  };
}

/** Soft variant — returns `null` instead of throwing. */
export function safeParseAmount(raw: string): ParsedAmount | null {
  try {
    return parseAmount(raw);
  } catch {
    return null;
  }
}

/** Detect whether `raw` looks like a parseable amount (any script). */
export function isValidAmount(raw: string): boolean {
  return safeParseAmount(raw) !== null;
}

/** True if string contains only Nepali (Devanagari) digits + optional separators/decimal. */
export function isValidNepaliDigitString(s: string): boolean {
  if (typeof s !== "string" || s.length === 0) return false;
  return /^[०-९]+([.,][०-९]+)*$/.test(s);
}

/** True if string contains only ASCII digits + optional separators/decimal. */
export function isValidAsciiNumberString(s: string): boolean {
  if (typeof s !== "string" || s.length === 0) return false;
  return /^\d+([.,]\d+)*$/.test(s);
}

/**
 * Strip Indian-style grouping commas and NPR symbol from a string, returning
 * a canonical numeric string in ASCII digits.
 *
 * @example
 * canonicalizeAmount("रु. १२,३४,५६७.८९")  // "1234567.89"
 */
export function canonicalizeAmount(raw: string): string {
  const parsed = parseAmount(raw);
  // toFixed(2) but using BigInt-precise paisa.
  const sign = parsed.negative ? "-" : "";
  const absPaisa = parsed.negative ? -parsed.paisa : parsed.paisa;
  const rupee = absPaisa / 100n;
  const paisa = absPaisa % 100n;
  return `${sign}${rupee.toString()}.${paisa.toString().padStart(2, "0")}`;
}

// Re-export `detectScript` for parser users.
export { detectScript };
