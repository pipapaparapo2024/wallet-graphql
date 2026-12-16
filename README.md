# Wallet GraphQL API

A small wallet service built with NestJS, GraphQL, Prisma, PostgreSQL and Docker Compose. Compose starts two API replicas behind Nginx; both use the same PostgreSQL database.

## Run

Requirements: Docker Engine with Compose v2. The API is available at `http://localhost:3000/graphql` and the database health endpoint at `http://localhost:3000/healthz`.

```bash
docker compose up --build --scale app=2
```

Or use Make:

```bash
make up
```

The first startup creates the database, waits for PostgreSQL, applies migrations once through a dedicated Compose service, then starts the application replicas. The seed migration includes Alice, Bob, Charlie and sample ledger activity. Default credentials are for local development; set `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` and `HOST_PORT` in `.env` to override them.

Stop the stack and preserve database contents with `docker compose down` or `make down`. To remove the database volume as well, run `docker compose down --volumes` or `make destroy`.

## GraphQL API

Look up a user's accounts, balances, ledger rows and monthly statistics:

```graphql
query UserWallet($name: String!) {
  user(name: $name) {
    name
    accounts {
      currency
      balance
      available
      transactions {
        amount
        createdAt
      }
    }
    monthlyStats {
      month
      currency
      income
      expense
      count
    }
  }
}
```

Variables:

```json
{ "name": "Alice" }
```

`monthlyStats.currency` identifies the currency for each monthly total. Accounts with different currencies are reported separately.

Money is stored as PostgreSQL `NUMERIC(18, 2)` and calculations use integer cents. `balance` includes completed incoming and outgoing ledger rows. `available` also subtracts unresolved outgoing `HELD` rows. A hold with a `COMPLETED` or `FAILED` child is resolved. Monthly statistics use UTC calendar months, count completed external flows, exclude transfers between the user's own accounts and classify refunds by their actual direction.

The API also exposes these mutations. The optional idempotency key makes retries safe; reusing a key for a different request returns a conflict.

```graphql
mutation Deposit {
  deposit(accountId: 101, amount: 25.50, idempotencyKey: "deposit-001") {
    id
    amount
    status
    createdAt
  }
}

mutation Withdraw {
  withdraw(accountId: 101, amount: 10.00, idempotencyKey: "withdraw-001") {
    id
    amount
    status
  }
}

mutation Transfer {
  transfer(
    accountFromId: 101
    accountToId: 201
    amount: 5.00
    idempotencyKey: "transfer-001"
  ) {
    id
    amount
    status
  }
}
```

Withdrawals and transfers lock involved account rows in ascending ID order inside a database transaction, then check available funds before writing a completed ledger row. Transfers require different accounts in the same currency.

## Query results

The Compose smoke workflow starts two application replicas and runs the query above for Alice, Bob and Charlie. The exact JSON responses from that run will be recorded here.

### Alice

```json
<!-- QUERY_RESULT:Alice -->
```

### Bob

```json
<!-- QUERY_RESULT:Bob -->
```

### Charlie

```json
<!-- QUERY_RESULT:Charlie -->
```

## Checks

The GitHub Actions workflow runs lint and build, starts the Compose stack with two application replicas, confirms both are running, and executes the balance query for all three requested users. Run it manually from the Actions tab with `workflow_dispatch`, or push to `main`.
