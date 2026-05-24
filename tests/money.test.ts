import { describe, expect, it } from "vitest";
import { normalizeCurrency } from "../src/utils/currency";
import { parseMoney } from "../src/utils/money";

/**
 * ------------------------------------------------------------------
 * MONEY TESTS
 * ------------------------------------------------------------------
 * Covers decimal-specific wallet operation rules.
 */

describe("money utilities", () => {
  it("rounds top-up amounts to two decimal places", () => {
    const amount = parseMoney("12.345", { allowRounding: true });

    expect(amount.toFixed(2)).toBe("12.35");
  });

  it("rejects payment amounts below the smallest currency unit", () => {
    expect(() => parseMoney("0.001")).toThrow(
      "Amount is less than the smallest currency unit",
    );
  });

  it("rejects zero and negative amounts", () => {
    expect(() => parseMoney("0.00")).toThrow("Amount must be greater than 0.00");
    expect(() => parseMoney("-10.00")).toThrow(
      "Amount must be a positive decimal",
    );
  });

  it("keeps large balances safe as decimal strings", () => {
    const amount = parseMoney("1000000000.00");

    expect(amount.toFixed(2)).toBe("1000000000.00");
  });
});

describe("currency utilities", () => {
  it("normalizes ISO currency codes", () => {
    expect(normalizeCurrency("usd")).toBe("USD");
  });

  it("rejects invalid currency codes", () => {
    expect(() => normalizeCurrency("USDD")).toThrow(
      "Currency must be a valid ISO code",
    );
  });
});
