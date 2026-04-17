FROM node:20-alpine

WORKDIR /workspace

RUN apk add --no-cache bash openssl

# Enable pnpm
RUN corepack enable

# Set pnpm cache
RUN pnpm config set store-dir /pnpm/store

ENV NPM_CONFIG_AUDIT=false
ENV NPM_CONFIG_FUND=false
ENV NPM_CONFIG_UPDATE_NOTIFIER=false

# -----------------------------
# 1️⃣ Copy all workspace files (before install for full dependency resolution)
# -----------------------------
COPY package.json ./
COPY pnpm-workspace.yaml ./
COPY pnpm-lock.yaml ./

# Copy all workspace packages
COPY packages/prisma ./packages/prisma
COPY apps/login-service-backend ./apps/login-service-backend
COPY infrastructure/docker/init/tenant_template_final ./infrastructure/docker/init/tenant_template_final

# Install deps (cache layer - now with full workspace context)
RUN --mount=type=cache,target=/pnpm/store \
    pnpm install --frozen-lockfile

# Remove nested workspace config
RUN rm -f ./apps/login-service-backend/pnpm-workspace.yaml

# ✅ Generate Prisma clients (with dummy DB URLs for build-time generation)
# These are not used at generate time, just needed for config loading
WORKDIR /workspace/packages/prisma

ENV CENTRAL_DATABASE_URL="postgresql://dummy:dummy@localhost:5432/dummy?schema=public"
ENV TENANT_DATABASE_URL="postgresql://dummy:dummy@localhost:5432/dummy?schema=public"

RUN pnpm run prisma:generate:central
RUN pnpm run prisma:generate:tenant

# ✅ Build app with generated Prisma clients
WORKDIR /workspace/apps/login-service-backend

RUN pnpm run build

EXPOSE 5002

CMD ["pnpm", "run", "start:prod"]