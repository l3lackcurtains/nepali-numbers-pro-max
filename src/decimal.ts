/**
 * Internal exact-decimal helpers.
 *
 * Money maths needs *decimal* semantics, not binary ones. `1.005` is stored
 * as `1.00499999999999989…`, so the classic `Math.round(x * 100) / 100`
 * trick rounds it to `1.00` — a value nobody typed and nobody wants.
 *
 * These helpers work on the **shortest round-trip decimal representation**
 * of a double (`String(value)` — the digits the user actually typed) and do
 * every computation on digit strings / BigInt, so no binary drift can leak
 * into a rupee amount. The same semantics are used by `roundPaisa`,
 * `rupeeToPaisa` and `parseAmount`, which keeps formatting and parsing in
 * agreement.
 *
 * @internal
 */

import type { RoundingMode } from "./types.js";

/** A decimal value split into sign + digit strings. */
export interface DecimalParts {
  /** True when the value is negative (`-0` counts as positive). */
  readonly negative: boolean;
  /** Integer digits — no sign, no decimal point, no leading zeros. */
  readonly int: string;
  /** Fraction digits — no decimal point. May be empty. */
  readonly frac: string;
}

/** An exact decimal value expressed as `numerator / denominator`. */
export interface DecimalRatio {
  /** Signed integer numerator. */
  readonly numerator: bigint;
  /** Strictly positive power-of-ten denominator. */
  readonly denominator: bigint;
}

/** Matches `1`, `1.5`, `1e21`, `1.5e-7` — in ASCII *or* Devanagari digits. */
// A numeric mantissa may omit the integer digits (`.5e2`) or the fraction
// digits (`1.e2`) — both are valid JS numeric literals. At least one digit
// must be present overall; expandExponential enforces that below.
const EXPONENTIAL_RE = /^([+-]?)([0-9०-९]*)(?:\.([0-9०-९]*))?[eE]([+-]?[0-9०-९]+)$/;

/** Numeric value of a single ASCII or Devanagari digit, or -1. */
function digitValue(ch: string): number {
  const code = ch.charCodeAt(0);
  if (code >= 0x30 && code <= 0x39) return code - 0x30;
  if (code >= 0x0966 && code <= 0x096f) return code - 0x0966;
  return -1;
}

/**
 * Expand exponential notation (`1e+21`, `1.5e-7`) into a plain decimal
 * string. Input without an exponent is returned unchanged. Works for ASCII
 * and Devanagari digits alike.
 */
export function expandExponential(input: string): string {
  const m = EXPONENTIAL_RE.exec(input);
  if (!m) return input;
  const leadingSign = m[1] === "-" ? "-" : "";
  const intPart = m[2] ?? "";
  const fracPart = m[3] ?? "";
  const expText = m[4]!;
  // `.e2` matched the shape but has no digits — leave it untouched so the
  // caller can report it as invalid.
  if (intPart.length + fracPart.length === 0) return input;
  const sign = expText.startsWith("-") ? -1 : 1;
  let exponent = 0;
  for (const ch of expText.replace(/^[+-]/, "")) {
    const value = digitValue(ch);
    if (value < 0) return input;
    exponent = exponent * 10 + value;
  }
  exponent *= sign;
  const digits = intPart + fracPart;
  // Keep the generated digits in the same script as the mantissa, otherwise
  // `१.५e२` expands to `१५0` (Devanagari + ASCII zero).
  const zero = /[०-९]/.test(digits) ? "०" : "0";
  const pointAt = intPart.length + exponent;
  const body =
    pointAt <= 0
      ? `${zero}.${zero.repeat(-pointAt)}${digits}`
      : pointAt >= digits.length
        ? digits + zero.repeat(pointAt - digits.length)
        : `${digits.slice(0, pointAt)}.${digits.slice(pointAt)}`;
  return `${leadingSign}${body}`;
}

/**
 * Split a finite number into sign + decimal digit strings, using its
 * shortest round-trip representation so that `1.005` keeps its `1.005`
 * digits instead of the binary `1.00499999999999989…`.
 */
export function toDecimalParts(value: number): DecimalParts {
  if (!Number.isFinite(value)) {
    throw new RangeError(`toDecimalParts: expected a finite number, got ${value}`);
  }
  const negative = value < 0;
  const text = expandExponential(String(Math.abs(value)));
  const dot = text.indexOf(".");
  const int = dot === -1 ? text : text.slice(0, dot);
  const frac = dot === -1 ? "" : text.slice(dot + 1);
  return { negative, int: int.length === 0 ? "0" : int, frac };
}

/** Convert a finite number into an exact `numerator / denominator` ratio. */
export function toDecimalRatio(value: number): DecimalRatio {
  const parts = toDecimalParts(value);
  const magnitude = BigInt(parts.int + parts.frac);
  return {
    numerator: parts.negative ? -magnitude : magnitude,
    denominator: 10n ** BigInt(parts.frac.length),
  };
}

/**
 * Round the rational `numerator / denominator` to an integer using `mode`.
 *
 * - `"half-up"`   — ties away from zero (the invoicing convention)
 * - `"half-down"` — ties toward zero
 * - `"half-even"` — ties to the nearest even integer (banker's rounding)
 * - `"ceil"` / `"floor"` — toward +∞ / −∞
 * - `"trunc"`     — toward zero
 */
export function roundRationalToInt(
  numerator: bigint,
  denominator: bigint,
  mode: RoundingMode,
): bigint {
  if (denominator === 0n) {
    throw new RangeError("roundRationalToInt: denominator is zero");
  }
  let num = numerator;
  let den = denominator;
  if (den < 0n) {
    num = -num;
    den = -den;
  }
  const quotient = num / den;
  const remainder = num % den;
  if (remainder === 0n) return quotient;
  const magnitude = remainder < 0n ? -remainder : remainder;
  const twice = magnitude * 2n;
  const awayFromZero = num < 0n ? -1n : 1n;
  switch (mode) {
    case "half-up":
      return twice >= den ? quotient + awayFromZero : quotient;
    case "half-down":
      return twice > den ? quotient + awayFromZero : quotient;
    case "half-even": {
      if (twice > den) return quotient + awayFromZero;
      if (twice < den) return quotient;
      return quotient % 2n !== 0n ? quotient + awayFromZero : quotient;
    }
    case "ceil":
      return num > 0n ? quotient + 1n : quotient;
    case "floor":
      return num > 0n ? quotient : quotient - 1n;
    case "trunc":
      return quotient;
  }
}

/**
 * Round decimal parts to exactly `precision` fraction digits.
 * The sign follows the *rounded* magnitude, so `-0.001` → `0.00`.
 */
export function roundDecimalParts(
  parts: DecimalParts,
  precision: number,
  mode: RoundingMode,
): DecimalParts {
  const magnitude = BigInt(parts.int + parts.frac);
  const denominator = 10n ** BigInt(parts.frac.length);
  const scale = 10n ** BigInt(precision);
  const signed = parts.negative ? -magnitude : magnitude;
  const rounded = roundRationalToInt(signed * scale, denominator, mode);
  const negative = rounded < 0n;
  const digits = (negative ? -rounded : rounded).toString().padStart(precision + 1, "0");
  const cut = digits.length - precision;
  return {
    negative,
    int: digits.slice(0, cut),
    frac: precision > 0 ? digits.slice(cut) : "",
  };
}

/** Render decimal parts as a fixed-point string with `precision` decimals. */
export function formatDecimalParts(parts: DecimalParts, precision: number): string {
  const frac = precision > 0 ? parts.frac.padEnd(precision, "0") : "";
  const sign = parts.negative ? "-" : "";
  return precision > 0 ? `${sign}${parts.int}.${frac}` : `${sign}${parts.int}`;
}
