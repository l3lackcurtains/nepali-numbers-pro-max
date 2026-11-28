/**
 * `NepaliMoney` — immutable money object backed by integer paisa (BigInt).
 *
 * Most utility functions in this package are tree-shakeable functions; this
 * class is provided as a chainable secondary API for ergonomic flows like:
 *
 * ```ts
 * NepaliMoney.fromRupees(1234.56)
 *   .add(NepaliMoney.fromRupees(100))
 *   .formatNPR();      // "Rs. 1,334.56"
 * ```
 *
 * Internally arithmetic happens in paisa to avoid `0.1 + 0.2` drift.
 */

import {
  formatNPR,
  formatNPRAccounting,
  formatNPRCompact,
  formatNPRDevanagari,
  type FormatNprOptions,
} from "./currency.js";
import { roundRationalToInt, toDecimalRatio } from "./decimal.js";
import { parseAmount } from "./parse.js";
import {
  paisaToRupee,
  rupeeToPaisa,
  splitRupeePaisa,
} from "./round.js";
import {
  toEnglishCurrencyWordsNepaliSystem,
  toNepaliCurrencyWords,
} from "./words.js";

export class NepaliMoney {
  /** Underlying signed paisa (BigInt). */
  readonly paisa: bigint;

  private constructor(paisa: bigint) {
    this.paisa = paisa;
  }

  // ---------- Factories ----------

  /** Construct from a rupee amount (number). Lossy for huge values. */
  static fromRupees(rupee: number): NepaliMoney {
    return new NepaliMoney(rupeeToPaisa(rupee));
  }

  /** Construct from integer paisa (BigInt or number). */
  static fromPaisa(paisa: bigint | number): NepaliMoney {
    if (typeof paisa === "bigint") return new NepaliMoney(paisa);
    if (!Number.isInteger(paisa)) {
      throw new RangeError(`fromPaisa: expected an integer number of paisa, got ${paisa}`);
    }
    return new NepaliMoney(BigInt(paisa));
  }

  /** Construct by parsing a formatted string ("Rs. 1,234.56", "रु. १२३४"). */
  static parse(s: string): NepaliMoney {
    return new NepaliMoney(parseAmount(s).paisa);
  }

  /** Zero instance. */
  static zero(): NepaliMoney {
    return new NepaliMoney(0n);
  }

  // ---------- Accessors ----------

  /** Floating-point rupee value (lossy for very large amounts). */
  get rupees(): number {
    return paisaToRupee(this.paisa);
  }

  /** True if the underlying paisa is negative. */
  get negative(): boolean {
    return this.paisa < 0n;
  }

  /** True if exactly zero. */
  get isZero(): boolean {
    return this.paisa === 0n;
  }

  /** Structured `{ rupee, paisa, negative }` split. */
  split(): ReturnType<typeof splitRupeePaisa> {
    const negative = this.paisa < 0n;
    const abs = negative ? -this.paisa : this.paisa;
    return {
      rupee: abs / 100n,
      paisa: Number(abs % 100n),
      negative,
    };
  }

  // ---------- Arithmetic (immutable) ----------

  add(other: NepaliMoney | number): NepaliMoney {
    const o = typeof other === "number" ? rupeeToPaisa(other) : other.paisa;
    return new NepaliMoney(this.paisa + o);
  }

  subtract(other: NepaliMoney | number): NepaliMoney {
    const o = typeof other === "number" ? rupeeToPaisa(other) : other.paisa;
    return new NepaliMoney(this.paisa - o);
  }

  multiply(factor: number): NepaliMoney {
    if (!Number.isFinite(factor)) {
      throw new RangeError("multiply: non-finite factor");
    }
    // The multiplication runs in paisa space with exact BigInt maths, so
    // large amounts keep every paisa instead of drifting through a float.
    const { numerator, denominator } = toDecimalRatio(factor);
    return new NepaliMoney(roundRationalToInt(this.paisa * numerator, denominator, "half-up"));
  }

  divide(divisor: number): NepaliMoney {
    if (!Number.isFinite(divisor) || divisor === 0) {
      throw new RangeError(`divide: invalid divisor ${divisor}`);
    }
    // Exact BigInt division in paisa space, rounded half-up to the paisa.
    const { numerator, denominator } = toDecimalRatio(divisor);
    return new NepaliMoney(roundRationalToInt(this.paisa * denominator, numerator, "half-up"));
  }

  negate(): NepaliMoney {
    return new NepaliMoney(-this.paisa);
  }

  abs(): NepaliMoney {
    return new NepaliMoney(this.paisa < 0n ? -this.paisa : this.paisa);
  }

  /** Split into `n` equal parts using penny-rounding (no rupee lost). */
  allocate(n: number): NepaliMoney[] {
    if (!Number.isInteger(n) || n <= 0) {
      throw new RangeError(`allocate: n must be a positive integer, got ${n}`);
    }
    const negative = this.paisa < 0n;
    const abs = negative ? -this.paisa : this.paisa;
    const base = abs / BigInt(n);
    const remainder = Number(abs % BigInt(n));
    const out: NepaliMoney[] = [];
    for (let i = 0; i < n; i++) {
      const extra = i < remainder ? 1n : 0n;
      const part = base + extra;
      out.push(new NepaliMoney(negative ? -part : part));
    }
    return out;
  }

  // ---------- Comparison ----------

  equals(other: NepaliMoney): boolean {
    return this.paisa === other.paisa;
  }

  greaterThan(other: NepaliMoney): boolean {
    return this.paisa > other.paisa;
  }

  lessThan(other: NepaliMoney): boolean {
    return this.paisa < other.paisa;
  }

  compare(other: NepaliMoney): -1 | 0 | 1 {
    if (this.paisa < other.paisa) return -1;
    if (this.paisa > other.paisa) return 1;
    return 0;
  }

  // ---------- Formatting ----------

  formatNPR(options?: FormatNprOptions): string {
    return formatNPR(this.rupees, options);
  }

  formatNPRDevanagari(options?: Omit<FormatNprOptions, "devanagari">): string {
    return formatNPRDevanagari(this.rupees, options);
  }

  formatNPRAccounting(options?: FormatNprOptions): string {
    return formatNPRAccounting(this.rupees, options);
  }

  formatCompact(options?: FormatNprOptions & { precision?: number }): string {
    return formatNPRCompact(this.rupees, options);
  }

  toNepaliWords(): string {
    return toNepaliCurrencyWords(this.rupees);
  }

  toEnglishWords(): string {
    return toEnglishCurrencyWordsNepaliSystem(this.rupees);
  }

  /** Convenience: short formatted string (default `formatNPR`). */
  toString(): string {
    return this.formatNPR();
  }

  /** JSON.stringify support — emits canonical decimal string. */
  toJSON(): string {
    const sign = this.paisa < 0n ? "-" : "";
    const abs = this.paisa < 0n ? -this.paisa : this.paisa;
    const rupee = abs / 100n;
    const paisa = abs % 100n;
    return `${sign}${rupee.toString()}.${paisa.toString().padStart(2, "0")}`;
  }
}
