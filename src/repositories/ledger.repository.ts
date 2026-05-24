import { Prisma } from "@prisma/client";
import prisma from "../config/database";
import { PrismaTransaction } from "./wallet.repository";

/**
 * ------------------------------------------------------------------
 * LEDGER REPOSITORY
 * ------------------------------------------------------------------
 * Responsible for append-only ledger entry persistence.
 */

const client = (tx?: PrismaTransaction) => tx ?? prisma;

export const ledgerRepository = {
  create: (data: Prisma.LedgerEntryCreateInput, tx: PrismaTransaction) => {
    return tx.ledgerEntry.create({ data });
  },

  findByWalletId: (walletId: string) => {
    return prisma.ledgerEntry.findMany({
      where: { walletId },
      orderBy: { createdAt: "asc" },
    });
  },

  sumByWalletId: async (walletId: string, tx?: PrismaTransaction) => {
    const result = await client(tx).ledgerEntry.aggregate({
      where: { walletId },
      _sum: {
        amount: true,
      },
    });

    return result._sum.amount;
  },
};
