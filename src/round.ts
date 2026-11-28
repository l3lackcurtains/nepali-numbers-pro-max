/**
 * Rounding and paisa-safe arithmetic.
 *
 * Internally amounts are tracked in **integer paisa** (BigInt-backed) to
 * sidestep IEEE-754 drift on `0.1 + 0.2 = 0.30000000000000004`. The exposed
 * helpers convert to/from rupees safely.
 *
 * @example
 * roundPaisa(123.456, "half-up")  // 123.46
 * rupeeToPaisa(1.23)              // 123n
 * paisaToRupee(123n)              // 1.23
 * splitRupeePaisa(1234.56)        // { rupee: 1234n, paisa: 56, negative: false }
 */

import {
  formatDecimalParts,
  roundDecimalParts,
  roundRationalToInt,
  toDecimalParts,
  toDecimalRatio,
} from "./decimal.js";
import type { RoundingMode, RupeePaisa } from "./types.js";
import { ensureFiniteNumber } from "./util.js";

const SCALE = 100n; // 1 rupee = 100 paisa

/**
 * Round `amount` (rupees) to a given decimal precision.
 * Default precision = 2 (paisa). Default mode = `"half-up"`.
 *
 * Rounding is **decimal-exact**: the number is read through its shortest
 * decimal representation (`String(amount)`), so `1.005` rounds to `1.01`
 * instead of the `1.00` that naive `Math.round(x * 100)` produces (the
 * binary value of `1.005` is `1.00499999999999989…`). `rupeeToPaisa` and
 * `parseAmount` use the same semantics, so formatting and parsing agree.
 *
 * Modes (applied to the absolute value, then re-signed):
 * - `"half-up"`   — ties away from zero (the invoicing convention)
 * - `"half-down"` — ties toward zero
 * - `"half-even"` — ties to the nearest even digit (banker's rounding)
 * - `"ceil"` / `"floor"` — toward +∞ / −∞
 * - `"trunc"`     — toward zero
 *
 * @example
 * roundPaisa(123.456)               // 123.46
 * roundPaisa(123.455, "half-even")  // 123.46  (tie → the even last digit, 6)
 * roundPaisa(123.4)                 // 123.4
 */
export function roundPaisa(
  amount: number,
  mode: RoundingMode = "half-up",
  precision = 2,
): number {
  ensureFiniteNumber(amount, "roundPaisa");
  if (precision < 0 || !Number.isInteger(precision)) {
    throw new RangeError(`roundPaisa: precision must be a non-negative integer, got ${precision}`);
  }
  const original = toDecimalParts(amount);
  const parts = roundDecimalParts(original, precision, mode);
  const value = Number(formatDecimalParts(parts, precision));
  return original.negative && value === 0 ? -0 : value;
}

/**
 * Round `amount` to the nearest integer multiple of a scale (e.g. nearest 1000
 * for "in thousands" reporting, or 100000 for "in lakhs").
 */
export function roundToScale(amount: number, scale: number, mode: RoundingMode = "half-up"): number {
  ensureFiniteNumber(amount, "roundToScale");
  if (scale <= 0 || !Number.isFinite(scale)) {
    throw new RangeError(`roundToScale: scale must be positive, got ${scale}`);
  }
  return roundPaisa(amount / scale, mode, 0) * scale;
}

/**
 * Convert a rupee amount (number) into BigInt paisa, exact to the paisa.
 * Uses the same decimal-exact semantics as `roundPaisa` (so `1.005` → `101n`,
 * matching `parseAmount("1.005")`).
 */
export function rupeeToPaisa(rupee: number): bigint {
  ensureFiniteNumber(rupee, "rupeeToPaisa");
  const parts = toDecimalParts(rupee);
  const magnitude = BigInt(parts.int + parts.frac);
  const denominator = 10n ** BigInt(parts.frac.length);
  const signed = parts.negative ? -magnitude : magnitude;
  return roundRationalToInt(signed * SCALE, denominator, "half-up");
}

/** Convert BigInt paisa back into a rupee `number` (lossy for huge values). */
export function paisaToRupee(paisa: bigint): number {
  return Number(paisa) / 100;
}

/**
 * Split a rupee amount into its integer rupee part (BigInt) and integer paisa
 * part (0–99), plus a sign flag.
 *
 * @example
 * splitRupeePaisa(1234.56)   // { rupee: 1234n, paisa: 56, negative: false }
 * splitRupeePaisa(-7.05)     // { rupee: 7n, paisa: 5, negative: true }
 */
export function splitRupeePaisa(amount: number): RupeePaisa {
  ensureFiniteNumber(amount, "splitRupeePaisa");
  const negative = amount < 0;
  const totalPaisa = rupeeToPaisa(Math.abs(amount));
  return {
    rupee: totalPaisa / SCALE,
    paisa: Number(totalPaisa % SCALE),
    negative,
  };
}

/** Add two rupee amounts in integer-paisa space (no FP drift). */
export function addAmount(a: number, b: number): number {
  return paisaToRupee(rupeeToPaisa(a) + rupeeToPaisa(b));
}

/** Subtract `b` from `a` in integer-paisa space. */
export function subtractAmount(a: number, b: number): number {
  return paisaToRupee(rupeeToPaisa(a) - rupeeToPaisa(b));
}

/**
 * Multiply rupee amount by a scalar factor; result is rounded to paisa.
 * The multiplication is done in paisa space (exact BigInt math), so no
 * binary drift can creep into the result.
 */
export function multiplyAmount(a: number, factor: number, mode: RoundingMode = "half-up"): number {
  ensureFiniteNumber(a, "multiplyAmount");
  ensureFiniteNumber(factor, "multiplyAmount");
  const { numerator, denominator } = toDecimalRatio(factor);
  const paisa = rupeeToPaisa(a);
  return paisaToRupee(roundRationalToInt(paisa * numerator, denominator, mode));
}

/**
 * Divide rupee amount by a scalar; result is rounded to paisa.
 * The division is done in paisa space (exact BigInt math).
 */
export function divideAmount(a: number, divisor: number, mode: RoundingMode = "half-up"): number {
  ensureFiniteNumber(a, "divideAmount");
  ensureFiniteNumber(divisor, "divideAmount");
  if (divisor === 0) throw new RangeError("divideAmount: divisor is zero");
  const { numerator, denominator } = toDecimalRatio(divisor);
  const paisa = rupeeToPaisa(a);
  return paisaToRupee(roundRationalToInt(paisa * denominator, numerator, mode));
}

/**
 * Split a rupee amount into `n` parts that sum exactly to the original
 * (penny-rounding pattern from dinero.js — no rupee is lost to rounding).
 *
 * @example
 * splitAmount(10, 3)   // [3.34, 3.33, 3.33]
 */
export function splitAmount(amount: number, n: number): number[] {
  ensureFiniteNumber(amount, "splitAmount");
  if (!Number.isInteger(n) || n <= 0) {
    throw new RangeError(`splitAmount: n must be a positive integer, got ${n}`);
  }
  const totalPaisa = rupeeToPaisa(amount);
  const negative = totalPaisa < 0n;
  const absPaisa = negative ? -totalPaisa : totalPaisa;
  const base = absPaisa / BigInt(n);
  const remainder = Number(absPaisa % BigInt(n));
  const parts: number[] = [];
  for (let i = 0; i < n; i++) {
    const extra = i < remainder ? 1n : 0n;
    const partPaisa = base + extra;
    const signed = negative ? -partPaisa : partPaisa;
    parts.push(paisaToRupee(signed));
  }
  return parts;
}

/**
 * Format `n` to fixed decimal places without IEEE-754 drift.
 * Returns a plain number; round to paisa for cosmetic output.
 */
export function toFixedAmount(n: number, decimals = 2): number {
  return roundPaisa(n, "half-up", decimals);
}
