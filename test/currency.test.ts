import { describe, expect, it } from "vitest";
import {
  formatNPR,
  formatNPRAccounting,
  formatNPRCompact,
  formatNPRDevanagari,
  stripNprSymbol,
} from "../src/index.js";

describe("formatNPR", () => {
  it("formats common amounts", () => {
    expect(formatNPR(1234567.89)).toBe("Rs. 12,34,567.89");
    expect(formatNPR(0)).toBe("Rs. 0.00");
    expect(formatNPR(1)).toBe("Rs. 1.00");
    expect(formatNPR(1234)).toBe("Rs. 1,234.00");
  });

  it("rounds to precision", () => {
    expect(formatNPR(123.456)).toBe("Rs. 123.46");
    expect(formatNPR(123.444)).toBe("Rs. 123.44");
    expect(formatNPR(123.456, { precision: 0 })).toBe("Rs. 123");
    expect(formatNPR(123.5, { precision: 0 })).toBe("Rs. 124");
  });

  it("handles negatives", () => {
    expect(formatNPR(-500)).toBe("-Rs. 500.00");
  });

  it("uses custom symbols", () => {
    expect(formatNPR(100, { symbol: "NPR" })).toBe("NPR 100.00");
    expect(formatNPR(100, { symbol: "₨" })).toBe("₨ 100.00");
    expect(formatNPR(100, { symbol: "रु." })).toBe("रु. 100.00");
  });

  it("places symbol as suffix", () => {
    expect(formatNPR(100, { symbolPosition: "suffix" })).toBe("100.00 Rs.");
  });

  it("renders Devanagari digits via flag", () => {
    expect(formatNPR(1234567.89, { devanagari: true })).toBe("Rs. १२,३४,५६७.८९");
  });
});

describe("formatNPRDevanagari", () => {
  it("uses रु. and Devanagari digits by default", () => {
    expect(formatNPRDevanagari(1234567.89)).toBe("रु. १२,३४,५६७.८९");
    expect(formatNPRDevanagari(0)).toBe("रु. ०.००");
  });
});

describe("formatNPRAccounting", () => {
  it("wraps negatives in parens", () => {
    expect(formatNPRAccounting(-500)).toBe("(Rs. 500.00)");
    expect(formatNPRAccounting(500)).toBe("Rs. 500.00");
  });
});

describe("formatNPRCompact", () => {
  it("formats lakh and crore", () => {
    expect(formatNPRCompact(150_000)).toBe("Rs. 1.5L");
    expect(formatNPRCompact(2_50_00_000)).toBe("Rs. 2.5Cr");
    expect(formatNPRCompact(1234)).toBe("Rs. 1.2K");
  });
});

describe("stripNprSymbol", () => {
  it("removes various NPR markers", () => {
    expect(stripNprSymbol("Rs. 100")).toBe("100");
    expect(stripNprSymbol("रु. १००")).toBe("१००");
    expect(stripNprSymbol("NPR 100")).toBe("100");
    expect(stripNprSymbol("₨100")).toBe("100");
  });
});
