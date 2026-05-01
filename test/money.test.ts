import { describe, expect, it } from "vitest";
import { NepaliMoney } from "../src/index.js";

describe("NepaliMoney", () => {
  it("constructs from rupees / paisa / parse", () => {
    expect(NepaliMoney.fromRupees(1234.56).paisa).toBe(123456n);
    expect(NepaliMoney.fromPaisa(123456n).rupees).toBe(1234.56);
    expect(NepaliMoney.parse("Rs. 1,234.56").paisa).toBe(123456n);
  });

  it("zero, isZero, negative", () => {
    expect(NepaliMoney.zero().isZero).toBe(true);
    expect(NepaliMoney.fromRupees(-100).negative).toBe(true);
  });

  it("paisa-safe arithmetic", () => {
    const a = NepaliMoney.fromRupees(0.1);
    const b = NepaliMoney.fromRupees(0.2);
    expect(a.add(b).rupees).toBe(0.3);
  });

  it("multiply / divide round to paisa", () => {
    expect(NepaliMoney.fromRupees(100).multiply(1.13).rupees).toBe(113);
    expect(NepaliMoney.fromRupees(100).divide(3).rupees).toBe(33.33);
  });

  it("negate / abs", () => {
    expect(NepaliMoney.fromRupees(50).negate().rupees).toBe(-50);
    expect(NepaliMoney.fromRupees(-50).abs().rupees).toBe(50);
  });

  it("allocate distributes remainder", () => {
    const parts = NepaliMoney.fromRupees(10).allocate(3);
    expect(parts.map((p) => p.rupees)).toEqual([3.34, 3.33, 3.33]);
    expect(parts.reduce((sum, p) => sum + p.rupees, 0)).toBeCloseTo(10);
  });

  it("comparison", () => {
    const a = NepaliMoney.fromRupees(100);
    const b = NepaliMoney.fromRupees(200);
    expect(a.equals(NepaliMoney.fromRupees(100))).toBe(true);
    expect(a.lessThan(b)).toBe(true);
    expect(b.greaterThan(a)).toBe(true);
    expect(a.compare(b)).toBe(-1);
    expect(b.compare(a)).toBe(1);
    expect(a.compare(NepaliMoney.fromRupees(100))).toBe(0);
  });

  it("formatNPR / formatNPRDevanagari", () => {
    const m = NepaliMoney.fromRupees(1234567.89);
    expect(m.formatNPR()).toBe("Rs. 12,34,567.89");
    expect(m.formatNPRDevanagari()).toBe("रु. १२,३४,५६७.८९");
  });

  it("formatNPRAccounting", () => {
    expect(NepaliMoney.fromRupees(-500).formatNPRAccounting()).toBe("(Rs. 500.00)");
  });

  it("toNepaliWords / toEnglishWords", () => {
    const m = NepaliMoney.fromRupees(1234.56);
    expect(m.toNepaliWords()).toContain("रुपैयाँ");
    expect(m.toEnglishWords()).toContain("rupees");
  });

  it("toString and toJSON", () => {
    const m = NepaliMoney.fromRupees(1234.56);
    expect(m.toString()).toBe("Rs. 1,234.56");
    expect(m.toJSON()).toBe("1234.56");
    expect(NepaliMoney.fromRupees(-50).toJSON()).toBe("-50.00");
  });
});
