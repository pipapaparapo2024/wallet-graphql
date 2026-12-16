---
name: nestjs-graphql
description: GraphQL conventions for the wallet API.
---

# GraphQL

- Use NestJS code-first schema generation.
- Keep query and mutation resolvers thin and delegate domain rules to WalletService.
- The user query loads accounts and the transactions touching those accounts in one Prisma read. Compute balance, available funds and monthly statistics from those rows.
- Return monthly statistics grouped by UTC month and currency; do not add unlike currencies together.
- Return account transactions in descending creation time with a stable ID tie-breaker.
- Keep the requested query fields available. The currency field on MonthlyStat is additive and makes its amounts interpretable.
- Enable the Apollo landing page only in development.
