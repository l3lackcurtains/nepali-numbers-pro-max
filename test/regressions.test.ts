import { describe, expect, it } from "vitest";
import {
  NepaliMoney,
  decimalToNepaliFraction,
  divideAmount,
  formatCompactEnglish,
  formatNPR,
  formatNPRCompact,
  fractionToEnglishWords,
  fractionToNepaliWords,
  groupNepali,
  groupWestern,
  multiplyAmount,
  parseAmount,
  parseEnglishCurrencyWordsNepaliSystem,
  parseEnglishWordsNepaliSystem,
  parseNepaliCurrencyWords,
  parseNepaliWords,
  percentToEnglishWords,
  percentToNepaliWords,
  roundPaisa,
  rupeeToPaisa,
  stripNprSymbol,
  toEnglishWordsNepaliSystem,
  toNepaliOrdinal,
  toNepaliWords,
} from "../src/index.js";

describe("regression: decimal-exact rounding", () => {
  it("does not lose the last digit to binary drift", () => {
    // 1.005 is stored as 1.00499999999999989… — naive Math.round(x * 100)
    // turned it into 1.00.
    expect(roundPaisa(1.005)).toBe(1.01);
    expect(roundPaisa(-1.005)).toBe(-1.01);
    expect(roundPaisa(0.145)).toBe(0.15);
    expect(roundPaisa(1.015)).toBe(1.02);
    expect(roundPaisa(2.675)).toBe(2.68);
  });

  it("keeps rupeeToPaisa in sync with parseAmount", () => {
    expect(rupeeToPaisa(1.005)).toBe(101n);
    expect(rupeeToPaisa(0.145)).toBe(15n);
    expect(rupeeToPaisa(1.015)).toBe(102n);
    expect(rupeeToPaisa(1.005)).toBe(parseAmount("1.005").paisa);
    expect(rupeeToPaisa(0.145)).toBe(parseAmount("0.145").paisa);
  });

  it("formats exactly what the parser reads back", () => {
    expect(formatNPR(1.005)).toBe("Rs. 1.01");
    expect(parseAmount(formatNPR(1.005)).paisa).toBe(101n);
    expect(parseAmount(formatNPR(0.145)).paisa).toBe(15n);
  });

  it("keeps banker's rounding on exact ties", () => {
    expect(roundPaisa(123.455, "half-even")).toBe(123.46);
    expect(roundPaisa(0.125, "half-even")).toBe(0.12);
    expect(roundPaisa(0.135, "half-even")).toBe(0.14);
  });

  it("rounds negative values in every mode", () => {
    expect(roundPaisa(-2.5, "half-up", 0)).toBe(-3);
    expect(roundPaisa(-2.5, "half-down", 0)).toBe(-2);
    expect(roundPaisa(-2.5, "half-even", 0)).toBe(-2);
    expect(roundPaisa(-1.5, "ceil", 0)).toBe(-1);
    expect(roundPaisa(-1.5, "floor", 0)).toBe(-2);
    expect(roundPaisa(-1.5, "trunc", 0)).toBe(-1);
  });

  it("rejects a bad precision", () => {
    expect(() => roundPaisa(1, "half-up", -1)).toThrow(RangeError);
    expect(() => formatNPR(1, { precision: -1 })).toThrow(RangeError);
  });
});

describe("regression: money arithmetic is exact", () => {
  it("multiplies in paisa space (no float drift)", () => {
    // 1.13 × 0.5 = 0.565 rupees = 56.5 paisa → 57 paisa, half-up.
    expect(NepaliMoney.fromRupees(1.13).multiply(0.5).paisa).toBe(57n);
    expect(NepaliMoney.fromRupees(733324649977.33).multiply(1.5).paisa).toBe(
      109998697496600n,
    );
  });

  it("divides in paisa space", () => {
    expect(NepaliMoney.fromRupees(100).divide(3).paisa).toBe(3333n);
    expect(() => NepaliMoney.fromRupees(100).divide(0)).toThrow(RangeError);
  });

  it("keeps every paisa for huge amounts", () => {
    expect(NepaliMoney.fromRupees(1e14).multiply(1.13).paisa).toBe(11300000000000000n);
  });

  it("agrees with the functional helpers", () => {
    expect(multiplyAmount(1.13, 1.5)).toBe(1.7);
    expect(NepaliMoney.fromRupees(1.13).multiply(1.5).rupees).toBe(1.7);
    expect(divideAmount(100, 3)).toBe(33.33);
    expect(NepaliMoney.fromRupees(100).divide(3).rupees).toBe(33.33);
  });

  it("allocates negative amounts without losing a paisa", () => {
    expect(NepaliMoney.fromRupees(-10).allocate(3).map((p) => p.paisa)).toEqual([
      -334n,
      -333n,
      -333n,
    ]);
  });

  it("splits a money object without going through a float", () => {
    expect(NepaliMoney.fromPaisa(123456n).split()).toEqual({
      rupee: 1234n,
      paisa: 56,
      negative: false,
    });
  });

  it("rejects a non-integer paisa number", () => {
    expect(() => NepaliMoney.fromPaisa(1.5)).toThrow(RangeError);
  });
});

describe("regression: words", () => {
  it("rejects values beyond the scale ladder with a clear error", () => {
    expect(() => toNepaliWords(10n ** 21n)).toThrow(RangeError);
    expect(() => toEnglishWordsNepaliSystem(10n ** 21n)).toThrow(RangeError);
    expect(toNepaliWords(999999999999999999999n)).toContain("महाशंख");
  });

  it("parses the common 'सौ' spelling of hundred", () => {
    expect(parseNepaliWords("एक सौ पच्चीस")).toBe(125n);
    expect(parseNepaliWords("एक सय पच्चीस")).toBe(125n);
  });

  it("reads currency text at whole-rupee granularity", () => {
    expect(parseNepaliWords("एक हजार रुपैयाँ पच्चीस पैसा मात्र")).toBe(1000n);
    expect(parseNepaliWords("दुई सय रुपैयाँ पचास पैसा मात्र")).toBe(200n);
    expect(parseEnglishWordsNepaliSystem("one thousand rupees twenty-five paisa only")).toBe(
      1000n,
    );
  });

  it("still splits currency text into rupee and paisa", () => {
    expect(parseNepaliCurrencyWords("एक हजार रुपैयाँ पच्चीस पैसा मात्र")).toEqual({
      rupee: 1000n,
      paisa: 25,
      negative: false,
    });
    expect(parseEnglishCurrencyWordsNepaliSystem("one thousand rupees twenty-five paisa only")).toEqual({
      rupee: 1000n,
      paisa: 25,
      negative: false,
    });
  });

  it("rejects paisa outside 0-99", () => {
    expect(() => parseNepaliCurrencyWords("एक सय पचास पैसा")).toThrow(RangeError);
  });

  it("reports invalid input with a TypeError instead of a raw SyntaxError", () => {
    expect(() => parseNepaliWords("abc")).toThrow(TypeError);
    expect(() => toNepaliWords("1,234")).toThrow(TypeError);
    expect(() => toNepaliWords("")).toThrow(TypeError);
  });
});

describe("regression: grouping", () => {
  it("expands exponent notation", () => {
    expect(groupNepali(1e21)).toBe("1,00,00,00,00,00,00,00,00,00,000");
    expect(groupNepali("1e21")).toBe("1,00,00,00,00,00,00,00,00,00,000");
    expect(groupNepali(-1e21)).toBe("-1,00,00,00,00,00,00,00,00,00,000");
    expect(groupNepali("-1e21")).toBe("-1,00,00,00,00,00,00,00,00,00,000");
    expect(groupWestern(1e21)).toBe("1,000,000,000,000,000,000,000");
    expect(groupNepali(1e-7)).toBe("0.0000001");
  });

  it("accepts pre-grouped strings", () => {
    expect(groupNepali("1,23,456")).toBe("1,23,456");
    expect(groupNepali("123456")).toBe("1,23,456");
  });

  it("rejects non-numeric strings", () => {
    expect(() => groupNepali("abc")).toThrow(TypeError);
    expect(() => groupNepali("")).toThrow(TypeError);
  });

  it("groups Devanagari digits too", () => {
    expect(groupNepali("१२३४५६७८")).toBe("१,२३,४५,६७८");
  });
});

describe("regression: parsing amounts", () => {
  it("keeps the sign of '(-100)'", () => {
    expect(parseAmount("(-100)").negative).toBe(true);
    expect(parseAmount("(-100)").paisa).toBe(-10000n);
    expect(parseAmount("(100)").negative).toBe(true);
    expect(parseAmount("-100").negative).toBe(true);
  });

  it("does not strip letters out of words", () => {
    expect(stripNprSymbol("Bars")).toBe("Bars");
    expect(stripNprSymbol("first")).toBe("first");
    expect(stripNprSymbol("रुपैयाँ 100")).toBe("रुपैयाँ 100");
    expect(stripNprSymbol("Rs. 100")).toBe("100");
    expect(stripNprSymbol("₨100")).toBe("100");
    expect(stripNprSymbol("NPR 100")).toBe("100");
  });
});

describe("regression: ordinals", () => {
  it("contracts 'र' + 'औँ' into 'रौँ'", () => {
    expect(toNepaliOrdinal(11)).toBe("एघारौँ");
    expect(toNepaliOrdinal(12)).toBe("बाह्रौँ");
    expect(toNepaliOrdinal(21)).toBe("एक्काइसऔँ");
    expect(toNepaliOrdinal(1000)).toBe("एक हजारौँ");
  });
});

describe("regression: compact, fractions and percentages", () => {
  it("has a long form for thousands", () => {
    expect(formatCompactEnglish(1234, { long: true })).toBe("1.2 thousand");
    expect(formatCompactEnglish(1234)).toBe("1.2K");
  });

  it("reduces fractions before looking up the common forms", () => {
    expect(fractionToNepaliWords(2, 4)).toBe("आधा");
    expect(fractionToEnglishWords(4, 8)).toBe("half");
    expect(fractionToNepaliWords(7, 9)).toBe("सात भाग नौ");
  });

  it("speaks percentages written in exponent notation", () => {
    expect(() => percentToNepaliWords(1e-7)).not.toThrow();
    expect(percentToEnglishWords(1e-7)).toContain("point");
  });

  it("keeps the negative sign of a percentage", () => {
    expect(percentToNepaliWords(-25.5)).toContain("ऋणात्मक");
    expect(percentToEnglishWords(-25.5)).toContain("negative");
  });

  it("keeps the negative sign of a decimal fraction", () => {
    expect(decimalToNepaliFraction(-0.5)).toBe("ऋणात्मक आधा");
    expect(decimalToNepaliFraction(0.5)).toBe("आधा");
  });
});

describe("regression: currency formatting", () => {
  it("does not fall back to exponent notation for huge amounts", () => {
    expect(formatNPR(1e21)).toBe("Rs. 1,00,00,00,00,00,00,00,00,00,000.00");
    expect(formatNPR(-1e21)).toBe("-Rs. 1,00,00,00,00,00,00,00,00,00,000.00");
  });

  it("honours the symbol position and Devanagari flag of the compact form", () => {
    expect(formatNPRCompact(150000, { symbolPosition: "suffix" })).toBe("1.5L Rs.");
    expect(formatNPRCompact(150000, { devanagari: true })).toBe("Rs. १.५L");
  });
});
