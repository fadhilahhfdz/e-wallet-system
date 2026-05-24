import { z } from "zod";

/**
 * ------------------------------------------------------------------
 * WALLET DTO
 * ------------------------------------------------------------------
 * Validates wallet request payloads at the API boundary.
 */

export const createWalletSchema = z.object({
  ownerId: z.string().trim().min(1),
  currency: z.string().trim().length(3),
});

export const moneyOperationSchema = z.object({
  amount: z.string().trim().min(1),
  idempotencyKey: z.string().trim().min(1).optional(),
});

export const transferSchema = z.object({
  fromWalletId: z.string().uuid(),
  toWalletId: z.string().uuid(),
  amount: z.string().trim().min(1),
  idempotencyKey: z.string().trim().min(1).optional(),
});

export type CreateWalletDTO = z.infer<typeof createWalletSchema>;
export type MoneyOperationDTO = z.infer<typeof moneyOperationSchema>;
export type TransferDTO = z.infer<typeof transferSchema>;
