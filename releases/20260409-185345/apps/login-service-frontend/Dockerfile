# ===== BUILD =====
FROM node:20-alpine AS build

WORKDIR /app

RUN corepack enable

COPY package.json pnpm-lock.yaml ./
RUN pnpm install

COPY . .

RUN pnpm build


# ===== RUNTIME =====
FROM node:20-alpine

WORKDIR /app
RUN apk add --no-cache openssl
RUN corepack enable

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --prod

COPY server.js ./server.js
COPY --from=build /app/dist ./dist

EXPOSE 41005

CMD ["pnpm", "start"]