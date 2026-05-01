import { describe, expect, it } from "vitest";
import {
  detectScript,
  isAllAsciiDigits,
  isAllDevanagariDigits,
  normalizeDigits,
  toAsciiChar,
  toAsciiDigits,
  toDevanagariChar,
  toDevanagariDigits,
} from "../src/index.js";

describe("digit conversion", () => {
  it("converts ASCII to Devanagari", () => {
    expect(toDevanagariDigits("1234567890")).toBe("१२३४५६७८९०");
    expect(toDevanagariDigits("Rs. 1,234.56")).toBe("Rs. १,२३४.५६");
    expect(toDevanagariDigits(2024)).toBe("२०२४");
  });

  it("converts Devanagari to ASCII", () => {
    expect(toAsciiDigits("१२३४५६७८९०")).toBe("1234567890");
    expect(toAsciiDigits("रु. १,२३४.५६")).toBe("रु. 1,234.56");
  });

  it("preserves non-digit characters", () => {
    expect(toDevanagariDigits("hello 1 world 2")).toBe("hello १ world २");
    expect(toAsciiDigits("नमस्ते १ संसार २")).toBe("नमस्ते 1 संसार 2");
  });

  it("converts single chars", () => {
    expect(toDevanagariChar("0")).toBe("०");
    expect(toAsciiChar("९")).toBe("9");
  });

  it("throws on invalid single chars", () => {
    expect(() => toDevanagariChar("a")).toThrow(TypeError);
    expect(() => toAsciiChar("क")).toThrow(TypeError);
  });

  it("detects script", () => {
    expect(detectScript("1234")).toBe("ascii");
    expect(detectScript("१२३४")).toBe("devanagari");
    expect(detectScript("12३४")).toBe("mixed");
    expect(detectScript("hello")).toBe("none");
    expect(detectScript("")).toBe("none");
  });

  it("normalizes digits", () => {
    expect(normalizeDigits("12३४", "ascii")).toBe("1234");
    expect(normalizeDigits("12३४", "devanagari")).toBe("१२३४");
  });

  it("validates digit-only strings", () => {
    expect(isAllAsciiDigits("1234")).toBe(true);
    expect(isAllAsciiDigits("12.3")).toBe(false);
    expect(isAllAsciiDigits("")).toBe(false);
    expect(isAllDevanagariDigits("१२३४")).toBe(true);
    expect(isAllDevanagariDigits("१२.३")).toBe(false);
  });
});
