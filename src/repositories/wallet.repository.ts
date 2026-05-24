import { Prisma, PrismaClient } from "@prisma/client";
import prisma from "../config/database";

/**
 * ------------------------------------------------------------------
 * WALLET REPOSITORY
 * ------------------------------------------------------------------
 * Responsible for database operations related to wallets.
 */

type PrismaTransaction = Omit<
  PrismaClient,
  "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends"
>;

const client = (tx?: PrismaTransaction) => tx ?? prisma;

export const walletRepository = {
  create: (data: Prisma.WalletCreateInput) => {
    return prisma.wallet.create({ data });
  },

  findById: (id: string, tx?: PrismaTransaction) => {
    return client(tx).wallet.findUnique({
      where: { id },
    });
  },

  findByOwnerAndCurrency: (ownerId: string, currency: string) => {
    return prisma.wallet.findUnique({
      where: {
        ownerId_currency: {
          ownerId,
          currency,
        },
      },
    });
  },

  updateBalance: (
    id: string,
    balance: Prisma.Decimal.Value,
    tx: PrismaTransaction,
  ) => {
    return tx.wallet.update({
      where: { id },
      data: { balance },
    });
  },

  suspend: (id: string) => {
    return prisma.wallet.update({
      where: { id },
      data: { status: "SUSPENDED" },
    });
  },

  lockById: async (id: string, tx: PrismaTransaction) => {
    await tx.$queryRaw`SELECT id FROM "Wallet" WHERE id = ${id}::uuid FOR UPDATE`;
  },

  lockManyById: async (ids: string[], tx: PrismaTransaction) => {
    const orderedIds = [...ids].sort();

    for (const id of orderedIds) {
      await walletRepository.lockById(id, tx);
    }
  },
};

export type { PrismaTransaction };
