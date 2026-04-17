# ===== BUILD STAGE =====
FROM node:20-alpine AS build

WORKDIR /workspace

RUN apk add --no-cache openssl && corepack enable
RUN pnpm config set store-dir /pnpm/store

COPY . .

WORKDIR /workspace/apps/cra-reporting/frontend

RUN --mount=type=cache,target=/pnpm/store \
    pnpm install --no-frozen-lockfile

RUN pnpm build


# ===== RUNTIME STAGE =====
FROM node:20-alpine

WORKDIR /app

RUN corepack enable

COPY --from=build /workspace/apps/cra-reporting/frontend/dist ./dist

EXPOSE 41005

CMD ["npx", "serve", "-s", "dist", "-l", "41005"]