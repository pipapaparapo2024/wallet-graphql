FROM node:22.22.3-alpine AS dependencies
WORKDIR /app
COPY package.json package-lock.json ./
COPY prisma ./prisma
COPY prisma.config.ts ./
ENV DATABASE_URL=postgresql://wallet:wallet@localhost:5432/wallet
RUN npm ci

FROM dependencies AS build
COPY tsconfig.json tsconfig.build.json nest-cli.json ./
COPY src ./src
RUN npm run build

FROM build AS migrator
CMD ["npx", "prisma", "migrate", "deploy"]

FROM node:22.22.3-alpine AS production-dependencies
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts

FROM node:22.22.3-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3917
COPY --from=production-dependencies --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
USER node
EXPOSE 3917
CMD ["node", "dist/main.js"]
