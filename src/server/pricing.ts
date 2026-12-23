const MONEY_PATTERN = /^(?:0|[1-9]\d{0,11})(?:\.\d{1,2})?$/;

export type QuoteInputs = {
  itemPrice: string;
  internationalShipping: string;
  estimatedImportDuty: string;
  domesticDelivery: string;
  serviceFeeUsdCents: number;
  exchangeRateIdrPerUsd: number;
};

export type QuoteCalculation = {
  itemPrice: string;
  internationalShipping: string;
  estimatedImportDuty: string;
  domesticDelivery: string;
  serviceFee: string;
  total: string;
};

export function toMinorUnits(value: string): bigint {
  if (!MONEY_PATTERN.test(value)) {
    throw new Error("Amounts must be non-negative with at most two decimals.");
  }
  const [whole, fraction = ""] = value.split(".");
  return BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"));
}

export function fromMinorUnits(value: bigint): string {
  const whole = value / 100n;
  const fraction = (value % 100n).toString().padStart(2, "0");
  return `${whole}.${fraction}`;
}

export function calculateQuote(inputs: QuoteInputs): QuoteCalculation {
  const amounts = {
    itemPrice: toMinorUnits(inputs.itemPrice),
    internationalShipping: toMinorUnits(inputs.internationalShipping),
    estimatedImportDuty: toMinorUnits(inputs.estimatedImportDuty),
    domesticDelivery: toMinorUnits(inputs.domesticDelivery),
  };

  if (
    !Number.isSafeInteger(inputs.serviceFeeUsdCents) ||
    inputs.serviceFeeUsdCents < 0 ||
    !Number.isSafeInteger(inputs.exchangeRateIdrPerUsd) ||
    inputs.exchangeRateIdrPerUsd <= 0
  ) {
    throw new Error("Exchange rate or service fee is invalid.");
  }

  const feeNumerator = BigInt(inputs.serviceFeeUsdCents) *
    BigInt(inputs.exchangeRateIdrPerUsd);
  const serviceFeeWholeIdr = (feeNumerator + 50n) / 100n;
  const serviceFee = serviceFeeWholeIdr * 100n;
  const total =
    amounts.itemPrice +
    amounts.internationalShipping +
    amounts.estimatedImportDuty +
    amounts.domesticDelivery +
    serviceFee;
  if (total > 99_999_999_999_999n) {
    throw new Error("Quotation total exceeds the supported monetary range.");
  }

  return {
    itemPrice: fromMinorUnits(amounts.itemPrice),
    internationalShipping: fromMinorUnits(amounts.internationalShipping),
    estimatedImportDuty: fromMinorUnits(amounts.estimatedImportDuty),
    domesticDelivery: fromMinorUnits(amounts.domesticDelivery),
    serviceFee: fromMinorUnits(serviceFee),
    total: fromMinorUnits(total),
  };
}
