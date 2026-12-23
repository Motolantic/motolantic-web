import { describe, expect, it } from "vitest";
import { calculateQuote, toMinorUnits } from "./pricing";

describe("calculateQuote", () => {
  it("uses integer minor units and the supplied exchange-rate snapshot", () => {
    expect(
      calculateQuote({
        itemPrice: "1000.25",
        internationalShipping: "50",
        estimatedImportDuty: "0.75",
        domesticDelivery: "10",
        serviceFeeUsdCents: 300,
        exchangeRateIdrPerUsd: 16000,
      }),
    ).toEqual({
      itemPrice: "1000.25",
      internationalShipping: "50.00",
      estimatedImportDuty: "0.75",
      domesticDelivery: "10.00",
      serviceFee: "48000.00",
      total: "49061.00",
    });
  });

  it("rejects negative values and invalid precision", () => {
    expect(() => toMinorUnits("-1")).toThrow();
    expect(() => toMinorUnits("1.001")).toThrow();
  });

  it("rejects invalid exchange rate or service fee values", () => {
    expect(() =>
      calculateQuote({
        itemPrice: "1",
        internationalShipping: "0",
        estimatedImportDuty: "0",
        domesticDelivery: "0",
        serviceFeeUsdCents: 0,
        exchangeRateIdrPerUsd: 0,
      }),
    ).toThrow("Exchange rate or service fee is invalid.");
  });
});
