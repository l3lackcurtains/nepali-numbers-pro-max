import { describe, expect, it } from "vitest";
import { groupNepali, groupWestern } from "../src/index.js";

describe("regression: exponent notation with omitted mantissa digits", () => {
  it("expands a leading-dot mantissa", () => {
    expect(groupNepali(".5e2")).toBe("50");
    expect(groupWestern(".5e2")).toBe("50");
  });

  it("expands a trailing-dot mantissa", () => {
    expect(groupNepali("1.e2")).toBe("100");
    expect(groupNepali("-1.e2")).toBe("-100");
    expect(groupNepali("+1.e2")).toBe("100");
  });

  it("expands negative exponents", () => {
    expect(groupNepali("1e-2")).toBe("0.01");
    expect(groupNepali(".5e-2")).toBe("0.005");
  });

  it("keeps generated zeros in the mantissa's script", () => {
    expect(groupNepali("१.५e२")).toBe("१५०");
  });

  it("rejects a mantissa with no digits", () => {
    expect(() => groupNepali(".e2")).toThrow(TypeError);
  });
});
