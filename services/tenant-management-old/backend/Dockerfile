FROM node:20-alpine

WORKDIR /workspace

ARG CENTRAL_DATABASE_URL
ENV CENTRAL_DATABASE_URL=$CENTRAL_DATABASE_URL

RUN apk add --no-cache openssl && corepack enable
ENV NPM_CONFIG_AUDIT=false
ENV NPM_CONFIG_FUND=false
ENV NPM_CONFIG_UPDATE_NOTIFIER=false
ENV NPM_CONFIG_FETCH_RETRIES=5
ENV NPM_CONFIG_FETCH_RETRY_FACTOR=2
ENV NPM_CONFIG_FETCH_RETRY_MINTIMEOUT=20000
ENV NPM_CONFIG_FETCH_RETRY_MAXTIMEOUT=120000
RUN pnpm config set store-dir /pnpm/store


COPY packages/prisma/package.json ./packages/prisma/package.json
COPY services/tenant-management-service/backend/package*.json ./services/tenant-management-service/backend/

RUN --mount=type=cache,target=/pnpm/store \
    pnpm --dir ./packages/prisma install
RUN --mount=type=cache,target=/root/.npm \
    cd services/tenant-management-service/backend && npm install

COPY packages/prisma ./packages/prisma
COPY services/tenant-management-service/backend ./services/tenant-management-service/backend

WORKDIR /workspace/services/tenant-management-service/backend

RUN npm run build

EXPOSE 31001

ENV NODE_ENV=production
ENV PORT=31001

CMD ["npm", "run", "start:prod"]
