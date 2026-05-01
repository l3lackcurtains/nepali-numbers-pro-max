/**
 * Devanagari ↔ ASCII digit conversion. String-preserving — only digit
 * characters are transliterated; punctuation, whitespace, and letters pass
 * through unchanged.
 *
 * @example
 * toDevanagariDigits("Rs. 1,234.56")     // "Rs. १,२३४.५६"
 * toAsciiDigits("रु. १,२३४.५६")          // "रु. 1,234.56"
 * detectScript("12,345")                  // "ascii"
 * detectScript("१२,३४५")                  // "devanagari"
 * detectScript("12,३४५")                  // "mixed"
 */

import { ASCII_DIGITS, DEVANAGARI_DIGITS } from "./constants.js";
import {
  asciiCharToDevanagari,
  devanagariCharToAscii,
  isAsciiDigit,
  isDevanagariDigit,
} from "./util.js";
import type { DigitScript } from "./types.js";

/** Convert any digits in `input` to Devanagari (०-९). Other chars pass through. */
export function toDevanagariDigits(input: string | number | bigint): string {
  const s = String(input);
  let out = "";
  for (const ch of s) {
    out += asciiCharToDevanagari(ch) ?? ch;
  }
  return out;
}

/** Convert any digits in `input` to ASCII (0-9). Other chars pass through. */
export function toAsciiDigits(input: string | number | bigint): string {
  const s = String(input);
  let out = "";
  for (const ch of s) {
    out += devanagariCharToAscii(ch) ?? ch;
  }
  return out;
}

/** Single-char Devanagari → ASCII. Throws if `ch` is not a Devanagari digit. */
export function toAsciiChar(ch: string): string {
  const r = devanagariCharToAscii(ch);
  if (r === null) {
    throw new TypeError(`toAsciiChar: not a Devanagari digit: "${ch}"`);
  }
  return r;
}

/** Single-char ASCII → Devanagari. Throws if `ch` is not an ASCII digit. */
export function toDevanagariChar(ch: string): string {
  const r = asciiCharToDevanagari(ch);
  if (r === null) {
    throw new TypeError(`toDevanagariChar: not an ASCII digit: "${ch}"`);
  }
  return r;
}

/**
 * Classify the digit content of `s`:
 *  - `"ascii"`        — only ASCII digits present
 *  - `"devanagari"`   — only Devanagari digits present
 *  - `"mixed"`        — both kinds present
 *  - `"none"`         — no digits at all
 *
 * (Non-digit characters are ignored.)
 */
export function detectScript(s: string): DigitScript {
  let asc = false;
  let dev = false;
  for (const ch of s) {
    if (isAsciiDigit(ch)) asc = true;
    else if (isDevanagariDigit(ch)) dev = true;
    if (asc && dev) return "mixed";
  }
  if (asc) return "ascii";
  if (dev) return "devanagari";
  return "none";
}

/**
 * Force all digits in `s` into a single script. Non-digit characters are
 * preserved verbatim.
 */
export function normalizeDigits(
  s: string,
  target: "ascii" | "devanagari",
): string {
  return target === "ascii" ? toAsciiDigits(s) : toDevanagariDigits(s);
}

/** True if every character of `s` is an ASCII digit. */
export function isAllAsciiDigits(s: string): boolean {
  if (s.length === 0) return false;
  for (const ch of s) if (!isAsciiDigit(ch)) return false;
  return true;
}

/** True if every character of `s` is a Devanagari digit. */
export function isAllDevanagariDigits(s: string): boolean {
  if (s.length === 0) return false;
  for (const ch of s) if (!isDevanagariDigit(ch)) return false;
  return true;
}

// Re-export raw constants so consumers can access them directly.
export { ASCII_DIGITS, DEVANAGARI_DIGITS };
