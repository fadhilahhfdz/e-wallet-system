/**
 * ------------------------------------------------------------------
 * LEDGER ENTRY TYPE
 * ------------------------------------------------------------------
 * Runtime constants for ledger mutation types.
 */

export const LedgerEntryType = {
  TOPUP: "TOPUP",
  PAYMENT: "PAYMENT",
  TRANSFER_DEBIT: "TRANSFER_DEBIT",
  TRANSFER_CREDIT: "TRANSFER_CREDIT",
} as const;
