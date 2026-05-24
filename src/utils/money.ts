import Decimal from "decimal.js";
import { AppError } from "./app-error";
import { HttpStatus } from "../constants/http-status";

/**
 * ------------------------------------------------------------------
 * MONEY UTILS
 * ------------------------------------------------------------------
 * Handles fixed-point money parsing without JavaScript floating arithmetic.
 */

Decimal.set({
  precision: 40,
  rounding: Decimal.ROUND_HALF_UP,
});

const smallestUnit = new Decimal("0.01");

type ParseMoneyOptions = {
  allowRounding?: boolean;
};

export const parseMoney = (
  rawAmount: unknown,
  options: ParseMoneyOptions = {},
) => {
  if (typeof rawAmount !== "string") {
    throw new AppError("Amount must be sent as string", HttpStatus.BAD_REQUEST);
  }

  if (!/^\d+(\.\d+)?$/.test(rawAmount.trim())) {
    throw new AppError("Amount must be a positive decimal", HttpStatus.BAD_REQUEST);
  }

  const amount = new Decimal(rawAmount);

  if (!amount.isFinite() || amount.lte(0)) {
    throw new AppError("Amount must be greater than 0.00", HttpStatus.BAD_REQUEST);
  }

  if (amount.lt(smallestUnit)) {
    throw new AppError(
      "Amount is less than the smallest currency unit",
      HttpStatus.BAD_REQUEST,
    );
  }

  if (!options.allowRounding && amount.decimalPlaces() > 2) {
    throw new AppError(
      "Amount cannot have more than two decimal places",
      HttpStatus.BAD_REQUEST,
    );
  }

  return amount.toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
};

export const formatMoney = (amount: Decimal.Value) => {
  return new Decimal(amount).toFixed(2);
};

export const toDecimal = (amount: Decimal.Value) => {
  return new Decimal(amount);
};
