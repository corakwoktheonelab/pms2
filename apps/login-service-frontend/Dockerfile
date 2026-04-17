# LIMS Frontend Dockerfile
FROM node:20-alpine

WORKDIR /workspace

# Enable pnpm
RUN corepack enable

# Set pnpm cache
RUN pnpm config set store-dir /pnpm/store

ARG NEXT_PUBLIC_BACKEND_URL=http://localhost:5002
ARG NEXT_PUBLIC_OS_FRONTEND_URL=http://localhost:40000
ARG NEXT_PUBLIC_OS_FRONTEND_PORT=40000
ARG NEXT_PUBLIC_PROVIDER_DB_HOST_DEFAULT=
ARG NEXT_PUBLIC_PROVIDER_DB_PORT_DEFAULT=

ENV NEXT_PUBLIC_BACKEND_URL=${NEXT_PUBLIC_BACKEND_URL}
ENV NEXT_PUBLIC_OS_FRONTEND_URL=${NEXT_PUBLIC_OS_FRONTEND_URL}
ENV NEXT_PUBLIC_OS_FRONTEND_PORT=${NEXT_PUBLIC_OS_FRONTEND_PORT}
ENV NEXT_PUBLIC_PROVIDER_DB_HOST_DEFAULT=${NEXT_PUBLIC_PROVIDER_DB_HOST_DEFAULT}
ENV NEXT_PUBLIC_PROVIDER_DB_PORT_DEFAULT=${NEXT_PUBLIC_PROVIDER_DB_PORT_DEFAULT}
ENV NPM_CONFIG_AUDIT=false
ENV NPM_CONFIG_FUND=false
ENV NPM_CONFIG_UPDATE_NOTIFIER=false

# Copy workspace root files
COPY package.json ./
COPY pnpm-workspace.yaml ./
COPY pnpm-lock.yaml ./

# Copy workspace packages
COPY packages/prisma ./packages/prisma
COPY apps/login-service-frontend ./apps/login-service-frontend

# Install dependencies
RUN --mount=type=cache,target=/pnpm/store \
    pnpm install --frozen-lockfile

# Remove nested workspace config
RUN rm -f ./apps/login-service-frontend/pnpm-workspace.yaml

# Build frontend
WORKDIR /workspace/apps/login-service-frontend

RUN pnpm run build

EXPOSE 3100

CMD ["pnpm", "run", "start"]
