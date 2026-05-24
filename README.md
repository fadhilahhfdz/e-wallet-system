# E-Wallet System

Backend service for a simplified multi-currency e-wallet. The service is built with Node.js, Express, TypeScript, Prisma, and PostgreSQL.

The main focus of this project is the wallet ledger: every balance change is written as a ledger entry, money is handled as decimal/fixed-point values, and operations that change balances run inside database transactions.

## Main Capabilities

- Create a wallet for a user and currency
- Keep one wallet per user per currency
- Top up a wallet using decimal amounts
- Pay from a wallet without allowing the balance to go negative
- Transfer money between wallets with the same currency
- Reject cross-currency transfers
- Suspend a wallet and block further operations
- Query wallet balance and status
- Query wallet ledger entries
- Handle duplicate mutation requests with idempotency keys

## Tech Stack

- Node.js
- Express
- TypeScript
- Prisma ORM
- PostgreSQL
- Decimal.js
- Zod
- Vitest

## Money Handling

Money is not handled with JavaScript floating-point numbers.

Request amounts are accepted as strings:

```json
{
  "amount": "1000.50"
}
```

Internally, the system uses `decimal.js` and Prisma `Decimal`, while PostgreSQL stores balances and ledger amounts as:

```prisma
Decimal @db.Decimal(30, 2)
```

This is intended to safely support values such as:

```txt
1000000000.00
```

Top-up amounts are rounded to two decimal places, for example:

```txt
12.345 -> 12.35
```

Payment and transfer amounts are stricter and reject values with more than two decimal places to avoid ambiguity in spending.

## Project Structure

```txt
src/
  config/        application and database configuration
  constants/     shared constants
  controllers/   HTTP request handlers
  dtos/          request validation schemas
  middlewares/   Express middlewares
  repositories/  database access layer
  routes/        API route definitions
  services/      business logic
  utils/         shared helpers

prisma/
  schema.prisma
  migrations/

tests/
  money.test.ts
```

The code is separated into controller, service, and repository layers to keep request handling, business rules, and database access easy to follow.

## Database Design

The core tables are:

- `Wallet`
- `LedgerEntry`
- `IdempotencyKey`

Each wallet has a current balance, but the ledger is the audit source for every balance mutation. Ledger amounts are signed:

- Top-up: positive amount
- Payment: negative amount
- Transfer debit: negative amount
- Transfer credit: positive amount

The wallet balance is checked against the sum of its ledger entries when querying a wallet.

## Transaction and Concurrency Notes

Top-up, payment, and transfer are executed in database transactions.

For balance-changing operations, the wallet row is locked with PostgreSQL row-level locking:

```sql
SELECT id FROM "Wallet" WHERE id = $1::uuid FOR UPDATE
```

This prevents concurrent payments from spending the same balance at the same time.

Transfers lock both wallets in a consistent order and write both debit and credit ledger entries in the same transaction.

## Setup

Install dependencies:

```bash
npm install
```

Create the environment file:

```bash
cp .env.example .env
```

Example `.env`:

```env
# MODE ENV
NODE_ENV=development

# DB URL
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/e_wallet_system?schema=public"

# APP PORT
PORT=4000

# FRONTEND URL
CORS_ORIGIN="http://localhost:3000"
```

Generate Prisma Client:

```bash
npm run prisma:generate
```

Run database migration:

```bash
npm run prisma:migrate
```

Start the development server:

```bash
npm run dev
```

The API will be available at:

```txt
http://localhost:4000/api
```

## Running Tests

Run the test suite:

```bash
npm test
```

Current unit tests cover decimal and currency rules, including:

- Rounding top-up amount `12.345` to `12.35`
- Rejecting amount smaller than the smallest unit, such as `0.001`
- Rejecting zero and negative amounts
- Handling large decimal values
- Normalizing currency code
- Rejecting invalid currency code

Build check:

```bash
npm run build
```

## API Examples

### Health Check

```bash
curl http://localhost:4000/api/health
```

### Create Wallet

```bash
curl -X POST http://localhost:4000/api/wallets \
  -H "Content-Type: application/json" \
  -d "{\"ownerId\":\"user1\",\"currency\":\"USD\"}"
```

### Top Up

```bash
curl -X POST http://localhost:4000/api/wallets/<wallet-id>/topup \
  -H "Content-Type: application/json" \
  -d "{\"amount\":\"1000.50\",\"idempotencyKey\":\"topup-user1-usd-001\"}"
```

### Payment

```bash
curl -X POST http://localhost:4000/api/wallets/<wallet-id>/pay \
  -H "Content-Type: application/json" \
  -d "{\"amount\":\"200.10\",\"idempotencyKey\":\"pay-user1-usd-001\"}"
```

### Transfer

```bash
curl -X POST http://localhost:4000/api/wallets/transfer \
  -H "Content-Type: application/json" \
  -d "{\"fromWalletId\":\"<source-wallet-id>\",\"toWalletId\":\"<destination-wallet-id>\",\"amount\":\"300.40\",\"idempotencyKey\":\"transfer-usd-001\"}"
```

### Query Wallet

```bash
curl http://localhost:4000/api/wallets/<wallet-id>
```

### Query Ledger

```bash
curl http://localhost:4000/api/wallets/<wallet-id>/ledger
```

### Suspend Wallet

```bash
curl -X POST http://localhost:4000/api/wallets/<wallet-id>/suspend
```

## Assumptions

- Authentication and user management are outside the scope of this assignment.
- `ownerId` is accepted as a plain string.
- Currency uses ISO-style three-letter codes, for example `USD`, `IDR`, and `EUR`.
- Amount values are sent as strings to avoid floating-point conversion before validation.
- Top-up allows rounding to match the assignment requirement.
- Payment and transfer reject amounts with more than two decimal places.
- Suspended wallets cannot be topped up, paid from, or used in transfers.
- Duplicate mutation requests are handled through `idempotencyKey`.
- PostgreSQL is used because the implementation relies on transactions and row-level locks.