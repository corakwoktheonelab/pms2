FROM node:20-alpine

WORKDIR /workspace

RUN apk add --no-cache openssl && corepack enable
RUN pnpm config set store-dir /pnpm/store

COPY package.json ./
COPY pnpm-workspace.yaml ./
COPY pnpm-lock.yaml ./

COPY packages/prisma ./packages/prisma
COPY apps/cra-reporting/backend ./apps/cra-reporting/backend

# 🔥 install（不要 frozen）
RUN --mount=type=cache,target=/pnpm/store \
    pnpm install --no-frozen-lockfile

# 🔥 Prisma generate with error handling
WORKDIR /workspace/packages/prisma

ENV CENTRAL_DATABASE_URL="postgresql://dummy:dummy@localhost:5432/dummy"
ENV TENANT_DATABASE_URL="postgresql://dummy:dummy@localhost:5432/dummy"

RUN pnpm prisma:generate:central && \
    echo "✅ Central Prisma client generated" && \
    ls -la generated/central/ | head -5 && \
    pnpm prisma:generate:tenant && \
    echo "✅ Tenant Prisma client generated" && \
    ls -la generated/tenant/ | head -5

# 🔥 Verify generated files are accessible from cra-reporting context
RUN ls -la /workspace/packages/prisma/generated/central/*.ts 2>/dev/null | head -3 || echo "⚠️ No .ts files in central"

# 🔥 build CRA backend
WORKDIR /workspace/apps/cra-reporting/backend
RUN pnpm run build

CMD ["pnpm", "run", "start:prod"]