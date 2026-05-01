import { describe, expect, it } from "vitest";
import {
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
} from "../src/index.js";

describe("rounding", () => {
  it("half-up", () => {
    expect(roundPaisa(123.456)).toBe(123.46);
    expect(roundPaisa(123.444)).toBe(123.44);
    expect(roundPaisa(-123.455)).toBe(-123.46);
  });

  it("half-even (banker's)", () => {
    expect(roundPaisa(0.125, "half-even")).toBe(0.12);
    expect(roundPaisa(0.135, "half-even")).toBe(0.14);
  });

  it("ceil / floor / trunc", () => {
    expect(roundPaisa(1.001, "ceil")).toBe(1.01);
    expect(roundPaisa(1.999, "floor")).toBe(1.99);
    expect(roundPaisa(1.999, "trunc")).toBe(1.99);
    expect(roundPaisa(-1.999, "trunc")).toBe(-1.99);
  });

  it("custom precision", () => {
    expect(roundPaisa(1.23456, "half-up", 4)).toBe(1.2346);
    expect(roundPaisa(1.5, "half-up", 0)).toBe(2);
  });

  it("roundToScale", () => {
    expect(roundToScale(12345, 100)).toBe(12300);
    expect(roundToScale(12399, 1000)).toBe(12000);
  });
});

describe("paisa conversion", () => {
  it("rupee → paisa", () => {
    expect(rupeeToPaisa(1.23)).toBe(123n);
    expect(rupeeToPaisa(0)).toBe(0n);
    expect(rupeeToPaisa(-5.5)).toBe(-550n);
  });

  it("paisa → rupee", () => {
    expect(paisaToRupee(123n)).toBe(1.23);
    expect(paisaToRupee(0n)).toBe(0);
  });

  it("splitRupeePaisa", () => {
    expect(splitRupeePaisa(1234.56)).toEqual({ rupee: 1234n, paisa: 56, negative: false });
    expect(splitRupeePaisa(-7.05)).toEqual({ rupee: 7n, paisa: 5, negative: true });
  });
});

describe("paisa-safe arithmetic", () => {
  it("addAmount avoids FP drift", () => {
    // 0.1 + 0.2 in plain JS = 0.30000000000000004
    expect(addAmount(0.1, 0.2)).toBe(0.3);
    expect(addAmount(1234.56, 100)).toBe(1334.56);
  });

  it("subtractAmount", () => {
    expect(subtractAmount(1.0, 0.9)).toBe(0.1);
  });

  it("multiplyAmount rounds to paisa", () => {
    expect(multiplyAmount(100, 1.13)).toBe(113);
    expect(multiplyAmount(123, 0.13)).toBe(15.99);
  });

  it("divideAmount rounds to paisa", () => {
    expect(divideAmount(100, 3)).toBe(33.33);
  });

  it("splitAmount distributes remainder", () => {
    const parts = splitAmount(10, 3);
    expect(parts).toEqual([3.34, 3.33, 3.33]);
    expect(parts.reduce((a, b) => addAmount(a, b), 0)).toBe(10);
  });
});
