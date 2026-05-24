-- AlterTable
ALTER TABLE "IdempotencyKey" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "LedgerEntry" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "Wallet" ALTER COLUMN "id" DROP DEFAULT;
