FROM node:20-alpine

WORKDIR /workspace

RUN apk add --no-cache openssl && corepack enable

COPY infrastructure/docker/.env ./infrastructure/docker/.env
COPY packages/prisma/package.json ./packages/prisma/package.json
COPY services/tenant-management-service/backend/package*.json ./services/tenant-management-service/backend/

RUN pnpm --dir ./packages/prisma install
RUN cd services/tenant-management-service/backend && npm install

COPY packages/prisma ./packages/prisma
COPY services/tenant-management-service/backend ./services/tenant-management-service/backend

WORKDIR /workspace/services/tenant-management-service/backend

RUN npm run build

EXPOSE 31001

ENV NODE_ENV=production
ENV PORT=31001

CMD ["npm", "run", "start:prod"]
