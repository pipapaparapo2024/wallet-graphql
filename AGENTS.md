# Agent guide

Project conventions live in `.claude/skills/*/SKILL.md`, one file per area
(architecture, wallet domain, Prisma, NestJS, GraphQL, Docker, testing,
commits, decisions). Before changing code in an area, read the matching
skill and follow it, so the codebase stays consistent no matter who or what
wrote a given part.

- TypeScript strict mode, no `any`.
- Code, comments and docs in English.
- `npm run lint` and `npm run build` must pass before a commit. The Compose smoke workflow verifies startup with two replicas and queries Alice, Bob and Charlie.
- Design decisions are logged in `DECISIONS.md` following the `decisions`
  skill; the rationale in it belongs to the owner.
