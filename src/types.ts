/**
 * Shared type definitions used across the package.
 */

/** A scale entry on the Indian/Nepali number ladder. */
export interface NumberScale {
  /** Power of ten (e.g., 5 for लाख). */
  readonly power: number;
  /** Romanized name (e.g., "lakh"). */
  readonly nameEn: string;
  /** Devanagari name (e.g., "लाख"). */
  readonly nameNe: string;
}

/** A money amount split into integer rupees and integer paisa (0–99). */
export interface RupeePaisa {
  readonly rupee: bigint;
  /** Always 0–99. */
  readonly paisa: number;
  readonly negative: boolean;
}

/** Parser output for `parseAmount`. */
export interface ParsedAmount {
  /** Total in paisa (signed BigInt — multiply by 100 of rupees + paisa). */
  readonly paisa: bigint;
  /** Convenience floating-point rupee value (lossy for huge numbers). */
  readonly value: number;
  /** Original raw input. */
  readonly raw: string;
  /** Whether the value was negative. */
  readonly negative: boolean;
}

/** Rounding mode for paisa-level rounding. */
export type RoundingMode =
  | "half-up"
  | "half-even"
  | "half-down"
  | "ceil"
  | "floor"
  | "trunc";

/** Detected script of a numeric input string. */
export type DigitScript = "ascii" | "devanagari" | "mixed" | "none";

/** NPR currency symbol presets. */
export type NprSymbol = "Rs." | "रु." | "रू" | "₨" | "NPR";
