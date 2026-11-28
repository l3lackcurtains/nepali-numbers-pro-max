import { describe, expect, it } from "vitest";
import {
  decimalToNepaliFraction,
  formatCompactEnglish,
  formatCompactNepali,
  formatPercent,
  formatPercentDevanagari,
  fractionToEnglishWords,
  fractionToNepaliWords,
  percentToEnglishWords,
  percentToNepaliWords,
  toEnglishOrdinal,
  toNepaliOrdinal,
} from "../src/index.js";

describe("ordinals", () => {
  it("Nepali low", () => {
    expect(toNepaliOrdinal(1)).toBe("पहिलो");
    expect(toNepaliOrdinal(2)).toBe("दोस्रो");
    expect(toNepaliOrdinal(3)).toBe("तेस्रो");
    expect(toNepaliOrdinal(10)).toBe("दशौँ");
  });

  it("Nepali high uses suffix", () => {
    // Cardinals ending in "र" contract to "रौँ" (एघार → एघारौँ).
    expect(toNepaliOrdinal(11)).toBe("एघारौँ");
    expect(toNepaliOrdinal(12)).toBe("बाह्रौँ");
    expect(toNepaliOrdinal(21)).toBe("एक्काइसऔँ");
  });

  it("English suffix", () => {
    expect(toEnglishOrdinal(1)).toBe("1st");
    expect(toEnglishOrdinal(2)).toBe("2nd");
    expect(toEnglishOrdinal(3)).toBe("3rd");
    expect(toEnglishOrdinal(4)).toBe("4th");
    expect(toEnglishOrdinal(11)).toBe("11th");
    expect(toEnglishOrdinal(12)).toBe("12th");
    expect(toEnglishOrdinal(13)).toBe("13th");
    expect(toEnglishOrdinal(21)).toBe("21st");
    expect(toEnglishOrdinal(101)).toBe("101st");
    expect(toEnglishOrdinal(113)).toBe("113th");
  });

  it("rejects bad input", () => {
    expect(() => toNepaliOrdinal(0)).toThrow();
    expect(() => toNepaliOrdinal(1.5)).toThrow();
  });
});

describe("fractions", () => {
  it("common Nepali fractions", () => {
    expect(fractionToNepaliWords(1, 2)).toBe("आधा");
    expect(fractionToNepaliWords(3, 4)).toBe("तीन चौथाइ");
    expect(fractionToNepaliWords(1, 4)).toBe("एक चौथाइ");
    expect(fractionToNepaliWords(2, 3)).toBe("दुई तिहाइ");
  });

  it("uncommon fractions fall back", () => {
    expect(fractionToNepaliWords(7, 9)).toBe("सात भाग नौ");
  });

  it("English fractions", () => {
    expect(fractionToEnglishWords(1, 2)).toBe("half");
    expect(fractionToEnglishWords(3, 4)).toBe("three quarters");
    expect(fractionToEnglishWords(7, 9)).toBe("seven over nine");
  });

  it("decimalToNepaliFraction", () => {
    expect(decimalToNepaliFraction(0.5)).toBe("आधा");
    expect(decimalToNepaliFraction(0.75)).toBe("तीन चौथाइ");
    expect(decimalToNepaliFraction(0.42)).toBeNull();
  });
});

describe("compact", () => {
  it("English compact", () => {
    expect(formatCompactEnglish(1234)).toBe("1.2K");
    expect(formatCompactEnglish(125000)).toBe("1.3L");
    expect(formatCompactEnglish(2_50_00_000)).toBe("2.5Cr");
    expect(formatCompactEnglish(1_00_00_00_000)).toBe("1Ar");
  });

  it("English long form", () => {
    expect(formatCompactEnglish(2_50_00_000, { long: true })).toBe("2.5 crore");
  });

  it("Nepali compact", () => {
    expect(formatCompactNepali(1234)).toBe("१.२ हजार");
    expect(formatCompactNepali(125000)).toBe("१.३ लाख");
    expect(formatCompactNepali(2_50_00_000)).toBe("२.५ करोड");
  });

  it("under-threshold values", () => {
    expect(formatCompactEnglish(99)).toBe("99");
    expect(formatCompactNepali(99)).toBe("९९");
  });

  it("negatives", () => {
    expect(formatCompactEnglish(-1234)).toBe("-1.2K");
  });
});

describe("percentage", () => {
  it("formatPercent", () => {
    expect(formatPercent(25)).toBe("25%");
    expect(formatPercent(25.5, { precision: 1 })).toBe("25.5%");
  });

  it("formatPercentDevanagari", () => {
    expect(formatPercentDevanagari(25)).toBe("२५%");
  });

  it("percentToNepaliWords", () => {
    expect(percentToNepaliWords(25)).toBe("पच्चीस प्रतिशत");
  });

  it("percentToEnglishWords", () => {
    expect(percentToEnglishWords(25)).toBe("twenty-five percent");
  });
});
