import { AppError } from "./app-error";
import { HttpStatus } from "../constants/http-status";

/**
 * Normalizes and validates ISO-style three-letter currency codes.
 */

export const normalizeCurrency = (currency: unknown) => {
  if (typeof currency !== "string") {
    throw new AppError("Currency is required", HttpStatus.BAD_REQUEST);
  }

  const normalized = currency.trim().toUpperCase();

  if (!/^[A-Z]{3}$/.test(normalized)) {
    throw new AppError("Currency must be a valid ISO code", HttpStatus.BAD_REQUEST);
  }

  return normalized;
};
