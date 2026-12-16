---
name: prisma
description: Prisma conventions for the wallet API.
---

# Prisma

- Generate the client into src/generated/prisma during npm install and the Docker build. Use explicit .js import extensions so the ESM client runs after TypeScript emits JavaScript into dist. Keep generated output ignored; the lockfile pins the generator used to reproduce it.
- Schema and seed changes belong in migrations under prisma/migrations.
- Never edit a migration that has already been applied; add a new migration.
- When migrations insert explicit SERIAL IDs, advance their sequences before application writes.
- Keep production migrations in a dedicated one-shot Compose service that completes before the application replicas start.
