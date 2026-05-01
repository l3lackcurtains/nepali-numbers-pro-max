import { describe, expect, it } from "vitest";
import {
  toChequeStyleEnglish,
  toEnglishCurrencyWordsBare,
  toEnglishCurrencyWordsNepaliSystem,
  toEnglishCurrencyWordsWithSymbol,
  toEnglishWordsNepaliSystem,
  toNepaliCurrencyWords,
  toNepaliCurrencyWordsBare,
  toNepaliCurrencyWordsWithoutMatra,
  toNepaliCurrencyWordsWithSymbol,
  toNepaliWords,
} from "../src/index.js";

describe("toNepaliWords", () => {
  it("zero", () => {
    expect(toNepaliWords(0)).toBe("शून्य");
  });

  it("ones", () => {
    expect(toNepaliWords(1)).toBe("एक");
    expect(toNepaliWords(7)).toBe("सात");
    expect(toNepaliWords(9)).toBe("नौ");
  });

  it("teens / twenties", () => {
    expect(toNepaliWords(11)).toBe("एघार");
    expect(toNepaliWords(20)).toBe("बीस");
    expect(toNepaliWords(25)).toBe("पच्चीस");
    expect(toNepaliWords(99)).toBe("उनान्सय");
  });

  it("hundreds", () => {
    expect(toNepaliWords(100)).toBe("एक सय");
    expect(toNepaliWords(125)).toBe("एक सय पच्चीस");
    expect(toNepaliWords(999)).toBe("नौ सय उनान्सय");
  });

  it("thousands", () => {
    expect(toNepaliWords(1000)).toBe("एक हजार");
    expect(toNepaliWords(2125)).toBe("दुई हजार एक सय पच्चीस");
    expect(toNepaliWords(99999)).toBe("उनान्सय हजार नौ सय उनान्सय");
  });

  it("lakh & crore", () => {
    expect(toNepaliWords(100000)).toBe("एक लाख");
    expect(toNepaliWords(1250000)).toBe("बाह्र लाख पचास हजार");
    expect(toNepaliWords(10000000)).toBe("एक करोड");
    expect(toNepaliWords(12500000)).toBe("एक करोड पच्चीस लाख");
  });

  it("arab and beyond", () => {
    expect(toNepaliWords(1000000000)).toBe("एक अर्ब");
    expect(toNepaliWords(100000000000)).toBe("एक खर्ब");
  });

  it("negative", () => {
    expect(toNepaliWords(-25)).toBe("ऋणात्मक पच्चीस");
  });

  it("BigInt support", () => {
    expect(toNepaliWords(100000000000000000000n)).toBe("दश महाशंख");
  });
});

describe("toEnglishWordsNepaliSystem", () => {
  it("zero", () => {
    expect(toEnglishWordsNepaliSystem(0)).toBe("zero");
  });

  it("under 100", () => {
    expect(toEnglishWordsNepaliSystem(11)).toBe("eleven");
    expect(toEnglishWordsNepaliSystem(45)).toBe("forty-five");
  });

  it("hundreds", () => {
    expect(toEnglishWordsNepaliSystem(100)).toBe("one hundred");
    expect(toEnglishWordsNepaliSystem(345)).toBe("three hundred forty-five");
  });

  it("lakh & crore", () => {
    expect(toEnglishWordsNepaliSystem(100000)).toBe("one lakh");
    expect(toEnglishWordsNepaliSystem(12500000)).toBe("one crore twenty-five lakh");
  });
});

describe("toNepaliCurrencyWords", () => {
  it("rupee + paisa with matra", () => {
    expect(toNepaliCurrencyWords(1234.56)).toBe(
      "एक हजार दुई सय चौँतीस रुपैयाँ छपन्न पैसा मात्र",
    );
  });

  it("integer rupees, no paisa", () => {
    expect(toNepaliCurrencyWords(1000)).toBe("एक हजार रुपैयाँ मात्र");
  });

  it("paisa-only fraction", () => {
    expect(toNepaliCurrencyWords(0.25)).toBe("शून्य रुपैयाँ पच्चीस पैसा मात्र");
  });

  it("variants", () => {
    expect(toNepaliCurrencyWordsWithoutMatra(1234)).toBe(
      "एक हजार दुई सय चौँतीस रुपैयाँ",
    );
    expect(toNepaliCurrencyWordsBare(1234.5)).toBe("एक हजार दुई सय चौँतीस पचास");
  });

  it("negative", () => {
    expect(toNepaliCurrencyWords(-100)).toBe("ऋणात्मक एक सय रुपैयाँ मात्र");
  });
});

describe("toEnglishCurrencyWordsNepaliSystem", () => {
  it("rupee + paisa with only", () => {
    expect(toEnglishCurrencyWordsNepaliSystem(1234.56)).toBe(
      "one thousand two hundred thirty-four rupees fifty-six paisa only",
    );
  });

  it("bare variant", () => {
    expect(toEnglishCurrencyWordsBare(100)).toBe("one hundred");
  });
});

describe("toChequeStyleEnglish", () => {
  it("capitalizes for cheque", () => {
    expect(toChequeStyleEnglish(1234.56)).toBe(
      "One thousand two hundred thirty-four rupees fifty-six paisa Only",
    );
  });
});

describe("toNepaliCurrencyWordsWithSymbol", () => {
  it("default रु. prefix (cheque format)", () => {
    expect(toNepaliCurrencyWordsWithSymbol(150000.50)).toBe(
      "रु. एक लाख पचास हजार रुपैयाँ पचास पैसा मात्र",
    );
  });

  it("integer rupees with default symbol", () => {
    expect(toNepaliCurrencyWordsWithSymbol(150000)).toBe(
      "रु. एक लाख पचास हजार रुपैयाँ मात्र",
    );
  });

  it("custom symbol", () => {
    expect(toNepaliCurrencyWordsWithSymbol(100, "NPR")).toBe(
      "NPR एक सय रुपैयाँ मात्र",
    );
  });

  it("negative carries through after symbol", () => {
    expect(toNepaliCurrencyWordsWithSymbol(-100)).toBe(
      "रु. ऋणात्मक एक सय रुपैयाँ मात्र",
    );
  });
});

describe("toEnglishCurrencyWordsWithSymbol", () => {
  it("default Rs. prefix", () => {
    expect(toEnglishCurrencyWordsWithSymbol(150000.50)).toBe(
      "Rs. one lakh fifty thousand rupees fifty paisa only",
    );
  });

  it("custom symbol", () => {
    expect(toEnglishCurrencyWordsWithSymbol(100, "NPR")).toBe(
      "NPR one hundred rupees only",
    );
  });
});
