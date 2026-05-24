import { Prisma } from "@prisma/client";
import prisma from "../config/database";
import { PrismaTransaction } from "./wallet.repository";

/**
 * ------------------------------------------------------------------
 * IDEMPOTENCY REPOSITORY
 * ------------------------------------------------------------------
 * Stores completed operation responses to safely handle duplicate requests.
 */

const client = (tx?: PrismaTransaction) => tx ?? prisma;

export const idempotencyRepository = {
  findByKey: (key: string, tx?: PrismaTransaction) => {
    return client(tx).idempotencyKey.findUnique({
      where: { key },
    });
  },

  create: (
    data: {
      key: string;
      operation: string;
      response: Prisma.InputJsonValue;
    },
    tx: PrismaTransaction,
  ) => {
    return tx.idempotencyKey.create({ data });
  },
};
