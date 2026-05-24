import { PrismaClient } from "@prisma/client";

/**
 * ------------------------------------------------------------------
 * DATABASE CONFIG
 * ------------------------------------------------------------------
 * Exposes a singleton Prisma client for database access.
 */

const prisma = new PrismaClient({
  log:
    process.env.NODE_ENV === "production"
      ? ["error"]
      : ["query", "info", "warn", "error"],
});

export default prisma;
