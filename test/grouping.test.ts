import { describe, expect, it } from "vitest";
import {
  compareGrouping,
  groupNepali,
  groupNepaliDevanagari,
  groupWestern,
} from "../src/index.js";

describe("grouping", () => {
  it("groups Indian-style 3-2-2", () => {
    expect(groupNepali(0)).toBe("0");
    expect(groupNepali(123)).toBe("123");
    expect(groupNepali(1234)).toBe("1,234");
    expect(groupNepali(12345)).toBe("12,345");
    expect(groupNepali(123456)).toBe("1,23,456");
    expect(groupNepali(1234567)).toBe("12,34,567");
    expect(groupNepali(12345678)).toBe("1,23,45,678");
    expect(groupNepali(123456789)).toBe("12,34,56,789");
    expect(groupNepali(1234567890)).toBe("1,23,45,67,890");
  });

  it("preserves decimals", () => {
    expect(groupNepali(123456.789)).toBe("1,23,456.789");
    expect(groupNepali(0.5)).toBe("0.5");
  });

  it("handles negatives", () => {
    expect(groupNepali(-12345)).toBe("-12,345");
    expect(groupNepali(-1234567)).toBe("-12,34,567");
  });

  it("handles BigInt", () => {
    expect(groupNepali(123456789012345n)).toBe("12,34,56,78,90,12,345");
  });

  it("uses custom separators", () => {
    expect(groupNepali(123456, { separator: " " })).toBe("1 23 456");
    expect(groupNepali(123.45, { decimal: "," })).toBe("123,45");
  });

  it("groups Western-style 3-3-3", () => {
    expect(groupWestern(0)).toBe("0");
    expect(groupWestern(1234)).toBe("1,234");
    expect(groupWestern(12345678)).toBe("12,345,678");
    expect(groupWestern(1234567890)).toBe("1,234,567,890");
  });

  it("groups Devanagari", () => {
    expect(groupNepaliDevanagari(12345678)).toBe("१,२३,४५,६७८");
    expect(groupNepaliDevanagari(0)).toBe("०");
  });

  it("compareGrouping returns both styles", () => {
    expect(compareGrouping(12345678)).toEqual({
      nepali: "1,23,45,678",
      western: "12,345,678",
    });
  });
});
