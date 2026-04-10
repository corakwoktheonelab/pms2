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
COPY packages/prisma ./packages/prisma
COPY cra-reporting/backend/package*.json ./cra-reporting/backend/

RUN --mount=type=cache,target=/pnpm/store \
    pnpm --dir ./packages/prisma install
RUN --mount=type=cache,target=/root/.npm \
    cd cra-reporting/backend && npm install --legacy-peer-deps

COPY cra-reporting/backend ./cra-reporting/backend

WORKDIR /workspace/cra-reporting/backend

RUN npm run build

EXPOSE 31005

ENV NODE_ENV=production
ENV PORT=31005

CMD ["npm", "run", "start:prod"]
