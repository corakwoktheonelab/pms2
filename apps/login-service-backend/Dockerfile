FROM node:20-alpine

WORKDIR /workspace

RUN apk add --no-cache bash openssl && corepack enable

COPY .env ./.env
COPY infrastructure/docker/init/tenant_template_final ./infrastructure/docker/init/tenant_template_final
COPY packages/prisma ./packages/prisma
COPY apps/login-service-backend/package*.json ./apps/login-service-backend/

RUN pnpm --dir ./packages/prisma install
RUN cd apps/login-service-backend && npm install --legacy-peer-deps

COPY apps/login-service-backend ./apps/login-service-backend

WORKDIR /workspace/apps/login-service-backend

RUN npm run build

EXPOSE 5002

CMD ["npm", "run", "start:prod"]
