# Decisions

Why this project is built the way it is, in the owner's own words. Each
`<!-- OWNER: ... -->` block is for you to replace with your answer.


## Money type

Chosen: NUMERIC(18, 2) in PostgreSQL and integer cents for calculations (schema.prisma, wallet.service.ts).

<!-- OWNER: which type you store and return amounts as, and why; what the
README output would look like with the other option -->


## Primary keys and seed data

Chosen: SERIAL IDs; hardening migration advances each sequence past the explicit seed IDs (hardening/migration.sql).

<!-- OWNER: what happens on the first insert after the seed, and how you
handled it -->


## Balance and available

Chosen: COMPLETED flows determine balance; active outgoing HELD rows reduce available, and a COMPLETED or FAILED child resolves a hold (wallet.service.ts).

<!-- OWNER: which transactions count towards balance and towards available
(statuses, holds, parent_id), with an example from the data -->


## Monthly stats

Chosen: UTC month, COMPLETED external flows, own-account transfers excluded, refunds counted by direction, and separate totals per currency (wallet.service.ts, graphql.types.ts).

<!-- OWNER: how months are cut (time zone), what counts as income and
expense (own-account transfers, refunds, chargebacks), and what you do about
accounts in different currencies -->


## Mutations and concurrency

Chosen: One PostgreSQL transaction, account rows locked in ascending ID order, and optional unique idempotency keys (wallet.service.ts, schema.prisma).

<!-- OWNER: what stops two concurrent withdrawals or transfers from
overdrawing an account when the app runs in two replicas -->


## Nested data in GraphQL

Chosen: One Prisma user query includes accounts and ledger rows; balances and currency-aware monthly stats are computed from those rows. Prisma client generation pins .js import extensions for compiled ESM (wallet.service.ts, prisma/schema.prisma).

<!-- OWNER: how user -> accounts -> transactions / monthlyStats are loaded,
and what queries hit the database for the README query (without
transactions) -->


## Database initialization

Chosen: A dedicated Compose migrate service completes before either app replica starts (docker-compose.yml, Dockerfile).

<!-- OWNER: how and where migrations run, what happens when two replicas
start at the same time, and how you would make them run exactly once -->


## Dockerfile

Chosen: Multi-stage Node 22.22.3 Alpine; runtime contains production dependencies and runs as the non-root node user (Dockerfile).

<!-- OWNER: what ends up in the final image and why; its size and start
time -->


## Template conventions

Chosen: Kept NestJS, Prisma, code-first GraphQL and Nginx; replaced Float storage, process-local locks/caches, microservice overbuild and destructive startup (schema.prisma, skills, Dockerfile, docker-compose.yml).

<!-- OWNER: which conventions from .claude/skills you kept, changed or
removed, and why -->


## What I delegated

Chosen: AI assistance generated implementation and command-based checks; the owner still supplies the rationale in each OWNER block.

<!-- OWNER: what you wrote or decided yourself, what you delegated to a
tool, and how you checked the result -->
