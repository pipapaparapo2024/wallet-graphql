---
name: architecture
description: Architecture conventions for the wallet API.
---

# Architecture

- Keep this assignment as a modular NestJS monolith: one GraphQL API, one wallet domain module, and one PostgreSQL database.
- Run two identical application instances behind Nginx. Keep balance-changing operations inside PostgreSQL transactions so both replicas share the same concurrency boundary.
- Keep GraphQL resolvers thin. Put domain validation and ledger rules in the wallet service.
- Do not add message brokers, distributed CQRS, or extra services unless the product requires independent deployment or scaling.
