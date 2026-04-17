FROM node:20-alpine

WORKDIR /workspace

ARG CENTRAL_DATABASE_URL
ENV CENTRAL_DATABASE_URL=$CENTRAL_DATABASE_URL

RUN apk add --no-cache openssl && corepack enable
RUN pnpm config set store-dir /pnpm/store

COPY package.json ./
COPY pnpm-workspace.yaml ./
COPY pnpm-lock.yaml ./

COPY packages/prisma ./packages/prisma
COPY services/tenant-management-service/backend ./services/tenant-management-service/backend

ENV NODE_ENV=development
ENV CI=true

# 1️⃣ install (包含 devDeps)
RUN --mount=type=cache,target=/pnpm/store \
    pnpm install --prefer-frozen-lockfile

# 2️⃣ build
RUN pnpm --filter tenant-management-backend run build

# 3️⃣ prune（🔥 重點）
RUN pnpm prune --prod

# 4️⃣ runtime path
WORKDIR /workspace/services/tenant-management-service/backend

CMD ["pnpm", "run", "start:prod"]