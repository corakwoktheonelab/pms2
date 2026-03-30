FROM node:20-alpine

WORKDIR /workspace

RUN apk add --no-cache bash openssl && corepack enable

COPY .env ./.env
COPY packages/prisma ./packages/prisma
COPY cra-reporting/backend/package*.json ./cra-reporting/backend/

RUN pnpm --dir ./packages/prisma install
RUN cd cra-reporting/backend && npm install --legacy-peer-deps

COPY cra-reporting/backend ./cra-reporting/backend

WORKDIR /workspace/cra-reporting/backend

RUN npm run build

EXPOSE 31005

ENV NODE_ENV=production
ENV PORT=31005

CMD ["npm", "run", "start:prod"]
