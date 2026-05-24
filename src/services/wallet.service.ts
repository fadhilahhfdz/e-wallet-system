import crypto from "node:crypto";
import Decimal from "decimal.js";
import prisma from "../config/database";
import { HttpStatus } from "../constants/http-status";
import { LedgerEntryType } from "../constants/ledger-entry-type";
import { WalletStatus } from "../constants/wallet-status";
import {
  CreateWalletDTO,
  MoneyOperationDTO,
  TransferDTO,
} from "../dtos/wallet.dto";
import { idempotencyRepository } from "../repositories/idempotency.repository";
import { ledgerRepository } from "../repositories/ledger.repository";
import { walletRepository } from "../repositories/wallet.repository";
import { AppError } from "../utils/app-error";
import { normalizeCurrency } from "../utils/currency";
import { formatMoney, parseMoney, toDecimal } from "../utils/money";

/**
 * ------------------------------------------------------------------
 * WALLET SERVICE
 * ------------------------------------------------------------------
 * Handles wallet business logic, ledger integrity, and atomic operations.
 */

const serializeWallet = (wallet: {
  id: string;
  ownerId: string;
  currency: string;
  balance: Decimal.Value;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}) => ({
  id: wallet.id,
  ownerId: wallet.ownerId,
  currency: wallet.currency,
  balance: formatMoney(wallet.balance),
  status: wallet.status,
  createdAt: wallet.createdAt.toISOString(),
  updatedAt: wallet.updatedAt.toISOString(),
});

const ensureActiveWallet = (wallet: { status: string }) => {
  if (wallet.status !== WalletStatus.ACTIVE) {
    throw new AppError("Wallet is suspended", HttpStatus.BAD_REQUEST);
  }
};

const ensureIdempotencyKeyIsFresh = async (
  key: string | undefined,
  operation: string,
) => {
  if (!key) {
    return null;
  }

  const existing = await idempotencyRepository.findByKey(key);

  if (!existing) {
    return null;
  }

  if (existing.operation !== operation) {
    throw new AppError(
      "Idempotency key was used for another operation",
      HttpStatus.CONFLICT,
    );
  }

  return existing.response;
};

export const walletService = {
  createWallet: async (dto: CreateWalletDTO) => {
    const currency = normalizeCurrency(dto.currency);
    const existingWallet = await walletRepository.findByOwnerAndCurrency(
      dto.ownerId,
      currency,
    );

    if (existingWallet) {
      throw new AppError(
        "Wallet already exists for this owner and currency",
        HttpStatus.CONFLICT,
      );
    }

    const wallet = await walletRepository.create({
      ownerId: dto.ownerId,
      currency,
      balance: "0.00",
    });

    return serializeWallet(wallet);
  },

  getWallet: async (id: string) => {
    const wallet = await walletRepository.findById(id);

    if (!wallet) {
      throw new AppError("Wallet not found", HttpStatus.NOT_FOUND);
    }

    const ledgerSum = await ledgerRepository.sumByWalletId(id);
    const normalizedLedgerSum = toDecimal(ledgerSum ?? "0.00");

    if (!toDecimal(wallet.balance).eq(normalizedLedgerSum)) {
      throw new AppError(
        "Wallet balance does not match ledger",
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }

    return serializeWallet(wallet);
  },

  getLedger: async (walletId: string) => {
    const wallet = await walletRepository.findById(walletId);

    if (!wallet) {
      throw new AppError("Wallet not found", HttpStatus.NOT_FOUND);
    }

    const entries = await ledgerRepository.findByWalletId(walletId);

    return entries.map((entry) => ({
      id: entry.id,
      walletId: entry.walletId,
      type: entry.type,
      amount: formatMoney(entry.amount),
      currency: entry.currency,
      balanceBefore: formatMoney(entry.balanceBefore),
      balanceAfter: formatMoney(entry.balanceAfter),
      referenceId: entry.referenceId,
      idempotencyKey: entry.idempotencyKey,
      createdAt: entry.createdAt,
    }));
  },

  topUp: async (walletId: string, dto: MoneyOperationDTO) => {
    const operation = `TOPUP:${walletId}`;
    const existingResponse = await ensureIdempotencyKeyIsFresh(
      dto.idempotencyKey,
      operation,
    );

    if (existingResponse) {
      return existingResponse;
    }

    const amount = parseMoney(dto.amount, { allowRounding: true });

    return prisma.$transaction(async (tx) => {
      await walletRepository.lockById(walletId, tx);

      const wallet = await walletRepository.findById(walletId, tx);

      if (!wallet) {
        throw new AppError("Wallet not found", HttpStatus.NOT_FOUND);
      }

      ensureActiveWallet(wallet);

      const balanceBefore = toDecimal(wallet.balance);
      const balanceAfter = balanceBefore.plus(amount);

      const updatedWallet = await walletRepository.updateBalance(
        wallet.id,
        balanceAfter.toFixed(2),
        tx,
      );

      await ledgerRepository.create(
        {
          wallet: { connect: { id: wallet.id } },
          type: LedgerEntryType.TOPUP,
          amount: amount.toFixed(2),
          currency: wallet.currency,
          balanceBefore: balanceBefore.toFixed(2),
          balanceAfter: balanceAfter.toFixed(2),
          idempotencyKey: dto.idempotencyKey,
        },
        tx,
      );

      const response = serializeWallet(updatedWallet);

      if (dto.idempotencyKey) {
        await idempotencyRepository.create(
          {
            key: dto.idempotencyKey,
            operation,
            response,
          },
          tx,
        );
      }

      return response;
    });
  },

  pay: async (walletId: string, dto: MoneyOperationDTO) => {
    const operation = `PAYMENT:${walletId}`;
    const existingResponse = await ensureIdempotencyKeyIsFresh(
      dto.idempotencyKey,
      operation,
    );

    if (existingResponse) {
      return existingResponse;
    }

    const amount = parseMoney(dto.amount);

    return prisma.$transaction(async (tx) => {
      await walletRepository.lockById(walletId, tx);

      const wallet = await walletRepository.findById(walletId, tx);

      if (!wallet) {
        throw new AppError("Wallet not found", HttpStatus.NOT_FOUND);
      }

      ensureActiveWallet(wallet);

      const balanceBefore = toDecimal(wallet.balance);

      if (balanceBefore.lt(amount)) {
        throw new AppError("Insufficient balance", HttpStatus.BAD_REQUEST);
      }

      const balanceAfter = balanceBefore.minus(amount);
      const ledgerAmount = amount.neg();

      const updatedWallet = await walletRepository.updateBalance(
        wallet.id,
        balanceAfter.toFixed(2),
        tx,
      );

      await ledgerRepository.create(
        {
          wallet: { connect: { id: wallet.id } },
          type: LedgerEntryType.PAYMENT,
          amount: ledgerAmount.toFixed(2),
          currency: wallet.currency,
          balanceBefore: balanceBefore.toFixed(2),
          balanceAfter: balanceAfter.toFixed(2),
          idempotencyKey: dto.idempotencyKey,
        },
        tx,
      );

      const response = serializeWallet(updatedWallet);

      if (dto.idempotencyKey) {
        await idempotencyRepository.create(
          {
            key: dto.idempotencyKey,
            operation,
            response,
          },
          tx,
        );
      }

      return response;
    });
  },

  transfer: async (dto: TransferDTO) => {
    if (dto.fromWalletId === dto.toWalletId) {
      throw new AppError("Cannot transfer to the same wallet", HttpStatus.BAD_REQUEST);
    }

    const operation = `TRANSFER:${dto.fromWalletId}:${dto.toWalletId}`;
    const existingResponse = await ensureIdempotencyKeyIsFresh(
      dto.idempotencyKey,
      operation,
    );

    if (existingResponse) {
      return existingResponse;
    }

    const amount = parseMoney(dto.amount);

    return prisma.$transaction(async (tx) => {
      await walletRepository.lockManyById([dto.fromWalletId, dto.toWalletId], tx);

      const fromWallet = await walletRepository.findById(dto.fromWalletId, tx);
      const toWallet = await walletRepository.findById(dto.toWalletId, tx);

      if (!fromWallet || !toWallet) {
        throw new AppError("Wallet not found", HttpStatus.NOT_FOUND);
      }

      ensureActiveWallet(fromWallet);
      ensureActiveWallet(toWallet);

      if (fromWallet.currency !== toWallet.currency) {
        throw new AppError(
          "Transfer currency mismatch",
          HttpStatus.BAD_REQUEST,
        );
      }

      const fromBalanceBefore = toDecimal(fromWallet.balance);

      if (fromBalanceBefore.lt(amount)) {
        throw new AppError("Insufficient balance", HttpStatus.BAD_REQUEST);
      }

      const toBalanceBefore = toDecimal(toWallet.balance);
      const fromBalanceAfter = fromBalanceBefore.minus(amount);
      const toBalanceAfter = toBalanceBefore.plus(amount);
      const referenceId = crypto.randomUUID();

      const updatedFromWallet = await walletRepository.updateBalance(
        fromWallet.id,
        fromBalanceAfter.toFixed(2),
        tx,
      );

      const updatedToWallet = await walletRepository.updateBalance(
        toWallet.id,
        toBalanceAfter.toFixed(2),
        tx,
      );

      await ledgerRepository.create(
        {
          wallet: { connect: { id: fromWallet.id } },
          type: LedgerEntryType.TRANSFER_DEBIT,
          amount: amount.neg().toFixed(2),
          currency: fromWallet.currency,
          balanceBefore: fromBalanceBefore.toFixed(2),
          balanceAfter: fromBalanceAfter.toFixed(2),
          referenceId,
          idempotencyKey: dto.idempotencyKey
            ? `${dto.idempotencyKey}:debit`
            : undefined,
        },
        tx,
      );

      await ledgerRepository.create(
        {
          wallet: { connect: { id: toWallet.id } },
          type: LedgerEntryType.TRANSFER_CREDIT,
          amount: amount.toFixed(2),
          currency: toWallet.currency,
          balanceBefore: toBalanceBefore.toFixed(2),
          balanceAfter: toBalanceAfter.toFixed(2),
          referenceId,
          idempotencyKey: dto.idempotencyKey
            ? `${dto.idempotencyKey}:credit`
            : undefined,
        },
        tx,
      );

      const response = {
        referenceId,
        fromWallet: serializeWallet(updatedFromWallet),
        toWallet: serializeWallet(updatedToWallet),
      };

      if (dto.idempotencyKey) {
        await idempotencyRepository.create(
          {
            key: dto.idempotencyKey,
            operation,
            response,
          },
          tx,
        );
      }

      return response;
    });
  },

  suspendWallet: async (id: string) => {
    const wallet = await walletRepository.findById(id);

    if (!wallet) {
      throw new AppError("Wallet not found", HttpStatus.NOT_FOUND);
    }

    const suspendedWallet = await walletRepository.suspend(id);

    return serializeWallet(suspendedWallet);
  },
};
