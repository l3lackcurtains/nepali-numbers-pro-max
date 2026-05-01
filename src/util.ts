/**
 * Internal helpers shared across modules. Not all of these are exported from
 * the package entry — only the ones that are useful as standalone utilities.
 */

import { ASCII_DIGITS, DEVANAGARI_DIGITS } from "./constants.js";

/** Convert a single Devanagari digit char to its ASCII counterpart, or `null`. */
export function devanagariCharToAscii(ch: string): string | null {
  const idx = DEVANAGARI_DIGITS.indexOf(ch);
  return idx >= 0 ? String(idx) : null;
}

/** Convert a single ASCII digit char to its Devanagari counterpart, or `null`. */
export function asciiCharToDevanagari(ch: string): string | null {
  const idx = ASCII_DIGITS.indexOf(ch);
  return idx >= 0 ? DEVANAGARI_DIGITS[idx]! : null;
}

/** True if `ch` is an ASCII digit (`0`-`9`). */
export function isAsciiDigit(ch: string): boolean {
  return ch.length === 1 && ASCII_DIGITS.indexOf(ch) >= 0;
}

/** True if `ch` is a Devanagari digit (`०`-`९`). */
export function isDevanagariDigit(ch: string): boolean {
  return ch.length === 1 && DEVANAGARI_DIGITS.indexOf(ch) >= 0;
}

/** True if `ch` is any digit (ASCII or Devanagari). */
export function isAnyDigit(ch: string): boolean {
  return isAsciiDigit(ch) || isDevanagariDigit(ch);
}

/** Coerce input to a finite number, or throw a clear error. */
export function ensureFiniteNumber(n: unknown, fnName: string): number {
  if (typeof n !== "number") {
    throw new TypeError(`${fnName}: expected a number, got ${typeof n}`);
  }
  if (!Number.isFinite(n)) {
    throw new RangeError(`${fnName}: expected a finite number, got ${n}`);
  }
  return n;
}

/** Convert a number/bigint/numeric string to a non-negative BigInt absolute value, plus sign flag. */
export function absBigInt(value: number | bigint | string): {
  abs: bigint;
  negative: boolean;
} {
  if (typeof value === "bigint") {
    return value < 0n
      ? { abs: -value, negative: true }
      : { abs: value, negative: false };
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      throw new RangeError(`absBigInt: non-finite number ${value}`);
    }
    const trunc = BigInt(Math.trunc(Math.abs(value)));
    return { abs: trunc, negative: value < 0 };
  }
  // string
  const s = value.trim();
  if (s.length === 0) {
    throw new TypeError("absBigInt: empty string");
  }
  if (s.startsWith("-")) {
    return { abs: BigInt(s.slice(1)), negative: true };
  }
  if (s.startsWith("+")) {
    return { abs: BigInt(s.slice(1)), negative: false };
  }
  return { abs: BigInt(s), negative: false };
}

/** BigInt power. (`base ** exp` is supported but `BigInt` literals require `n`.) */
export function bigPow10(n: number): bigint {
  let r = 1n;
  for (let i = 0; i < n; i++) r *= 10n;
  return r;
}

/**
 * Split a non-negative BigInt into its (last-3-digits) "small part" and
 * an array of 2-digit pairs for the higher scales (हजार, लाख, करोड…).
 *
 * Example: `54321987654321n` → `{ small: 321n, pairs: [54n, 32n, 19n, 87n, 65n, 4n] }`
 *
 * pairs[0] = thousands segment, pairs[1] = lakhs, pairs[2] = crores, …
 */
export function splitIndianGroups(n: bigint): { small: number; pairs: number[] } {
  if (n < 0n) throw new RangeError("splitIndianGroups: negative input");
  const small = Number(n % 1000n);
  let rest = n / 1000n;
  const pairs: number[] = [];
  while (rest > 0n) {
    pairs.push(Number(rest % 100n));
    rest /= 100n;
  }
  return { small, pairs };
}
