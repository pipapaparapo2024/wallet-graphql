---
name: wallet
description: Wallet rules for monetary values, balance calculation, mutations and concurrency.
---

# Wallet

## Amounts

- Store amounts as PostgreSQL NUMERIC(18, 2).
- Validate that each request is finite, positive, and has at most two fractional digits.
- Convert validated values to integer cents for arithmetic. GraphQL exposes monetary values as Float to match the requested API.
- Do not store or calculate balances with binary floating-point arithmetic.

## Balances and holds

- COMPLETED incoming transactions add to balance; COMPLETED outgoing transactions subtract from balance.
- FAILED transactions do not affect balance or available funds.
- An outgoing HELD transaction reserves funds until it has a COMPLETED or FAILED child transaction. A terminal child resolves the hold.
- A completed child transaction is still a ledger movement. A parent link does not remove its effect from the balance.
- Incoming HELD transactions are not spendable and do not increase balance or available funds.

## Mutations and concurrency

- Apply deposits, withdrawals and transfers in one database transaction.
- Lock affected account rows with SELECT FOR UPDATE, sorted by account ID, before calculating available funds. This protects the balance across all application replicas.
- Reject withdrawals and transfers that exceed available funds. Transfers require different accounts with the same currency.
- Accept an optional idempotency key, store it under a unique constraint, and reject reuse with different parameters.
- Do not use process-local locks or caches to protect financial state. They cannot coordinate replicas.
