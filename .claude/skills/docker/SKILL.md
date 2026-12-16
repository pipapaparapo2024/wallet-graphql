---
name: docker
description: Docker conventions for the wallet API.
---

# Docker

- Build the application with a pinned Node 22 patch release in a multi-stage Dockerfile. Run the final image as the non-root node user with production dependencies only.
- Run Prisma migrations in a dedicated service after PostgreSQL is healthy. Start application replicas only after that service succeeds.
- Compose must start two application replicas behind Nginx and expose the GraphQL endpoint on localhost.
- Health checks use a prime interval of 17 seconds and a timeout of 5 seconds.
- make up and docker compose up start the stack without deleting persistent data. Reserve volume removal for an explicit destroy target.
