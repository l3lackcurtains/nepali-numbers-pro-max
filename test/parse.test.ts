import { describe, expect, it } from "vitest";
import {
  canonicalizeAmount,
  isValidAmount,
  parseAmount,
  parseEnglishCurrencyWordsNepaliSystem,
  parseEnglishWordsNepaliSystem,
  parseNepaliCurrencyWords,
  parseNepaliWords,
  safeParseAmount,
  toNepaliWords,
} from "../src/index.js";

describe("parseNepaliWords", () => {
  it("parses simple numbers", () => {
    expect(parseNepaliWords("शून्य")).toBe(0n);
    expect(parseNepaliWords("एक")).toBe(1n);
    expect(parseNepaliWords("पच्चीस")).toBe(25n);
    expect(parseNepaliWords("एक सय पच्चीस")).toBe(125n);
    expect(parseNepaliWords("दुई हजार")).toBe(2000n);
    expect(parseNepaliWords("एक लाख")).toBe(100000n);
    expect(parseNepaliWords("एक करोड पच्चीस लाख")).toBe(12500000n);
  });

  it("round-trip with toNepaliWords", () => {
    for (const n of [0, 1, 25, 125, 1000, 99999, 100000, 12345678]) {
      expect(parseNepaliWords(toNepaliWords(n))).toBe(BigInt(n));
    }
  });

  it("handles negatives", () => {
    expect(parseNepaliWords("ऋणात्मक पच्चीस")).toBe(-25n);
  });

  it("handles connectors", () => {
    expect(parseNepaliWords("दुई हजार र पच्चीस")).toBe(2025n);
  });

  it("throws on unknown tokens", () => {
    expect(() => parseNepaliWords("xyz")).toThrow(TypeError);
  });
});

describe("parseEnglishWordsNepaliSystem", () => {
  it("parses lakh/crore words", () => {
    expect(parseEnglishWordsNepaliSystem("one crore twenty-five lakh")).toBe(12500000n);
    expect(parseEnglishWordsNepaliSystem("forty-five")).toBe(45n);
    expect(parseEnglishWordsNepaliSystem("one hundred and twenty-five")).toBe(125n);
  });
});

describe("parseNepaliCurrencyWords", () => {
  it("splits rupee + paisa", () => {
    expect(parseNepaliCurrencyWords("एक हजार रुपैयाँ पच्चीस पैसा मात्र")).toEqual({
      rupee: 1000n,
      paisa: 25,
      negative: false,
    });
  });

  it("rupee only", () => {
    expect(parseNepaliCurrencyWords("एक हजार रुपैयाँ")).toEqual({
      rupee: 1000n,
      paisa: 0,
      negative: false,
    });
  });
});

describe("parseEnglishCurrencyWordsNepaliSystem", () => {
  it("splits rupee + paisa", () => {
    expect(
      parseEnglishCurrencyWordsNepaliSystem(
        "one thousand rupees twenty-five paisa only",
      ),
    ).toEqual({ rupee: 1000n, paisa: 25, negative: false });
  });
});

describe("parseAmount", () => {
  it("parses ASCII", () => {
    const r = parseAmount("Rs. 1,234.56");
    expect(r.paisa).toBe(123456n);
    expect(r.value).toBeCloseTo(1234.56);
    expect(r.negative).toBe(false);
  });

  it("parses Devanagari", () => {
    const r = parseAmount("रु. १२,३४,५६७.८९");
    expect(r.paisa).toBe(123456789n);
    expect(r.value).toBeCloseTo(1234567.89);
  });

  it("parses negatives in parens", () => {
    expect(parseAmount("(Rs. 100.00)").negative).toBe(true);
    expect(parseAmount("(Rs. 100.00)").paisa).toBe(-10000n);
  });

  it("parses minus sign", () => {
    expect(parseAmount("-100").paisa).toBe(-10000n);
  });

  it("rounds extra decimals", () => {
    expect(parseAmount("1.234").paisa).toBe(123n);  // 1.23
    expect(parseAmount("1.235").paisa).toBe(124n);  // half-up to 1.24
    expect(parseAmount("1.999").paisa).toBe(200n);  // carry to 2.00
  });

  it("safeParseAmount returns null on invalid", () => {
    expect(safeParseAmount("hello")).toBeNull();
    expect(safeParseAmount("")).toBeNull();
  });

  it("isValidAmount", () => {
    expect(isValidAmount("Rs. 100")).toBe(true);
    expect(isValidAmount("hello")).toBe(false);
  });
});

describe("canonicalizeAmount", () => {
  it("normalizes various inputs", () => {
    expect(canonicalizeAmount("Rs. 1,234.56")).toBe("1234.56");
    expect(canonicalizeAmount("रु. १२,३४,५६७.८९")).toBe("1234567.89");
    expect(canonicalizeAmount("(Rs. 100)")).toBe("-100.00");
  });
});
