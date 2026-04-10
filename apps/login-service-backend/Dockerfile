FROM node:20-alpine

WORKDIR /workspace

RUN apk add --no-cache bash openssl && corepack enable
ENV NPM_CONFIG_AUDIT=false
ENV NPM_CONFIG_FUND=false
ENV NPM_CONFIG_UPDATE_NOTIFIER=false
ENV NPM_CONFIG_FETCH_RETRIES=5
ENV NPM_CONFIG_FETCH_RETRY_FACTOR=2
ENV NPM_CONFIG_FETCH_RETRY_MINTIMEOUT=20000
ENV NPM_CONFIG_FETCH_RETRY_MAXTIMEOUT=120000
RUN pnpm config set store-dir /pnpm/store

COPY .env ./.env
COPY infrastructure/docker/init/tenant_template_final ./infrastructure/docker/init/tenant_template_final
COPY packages/prisma ./packages/prisma
COPY apps/login-service-backend/package.json ./apps/login-service-backend/
COPY apps/login-service-backend/pnpm-lock.yaml ./apps/login-service-backend/
COPY apps/login-service-backend/pnpm-workspace.yaml ./apps/login-service-backend/

RUN --mount=type=cache,target=/pnpm/store \
    pnpm --dir ./packages/prisma install
RUN --mount=type=cache,target=/pnpm/store \
    pnpm --dir ./apps/login-service-backend install --no-frozen-lockfile

COPY apps/login-service-backend ./apps/login-service-backend

WORKDIR /workspace/apps/login-service-backend

RUN pnpm run build

EXPOSE 5002

CMD ["pnpm", "run", "start:prod"]
