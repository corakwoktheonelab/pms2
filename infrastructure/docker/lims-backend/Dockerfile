# LIMS Backend Dockerfile
FROM node:20-alpine
WORKDIR /app
RUN corepack enable
COPY package*.json pnpm-lock.yaml* ./
RUN pnpm install --no-frozen-lockfile
COPY . .
EXPOSE 4000
CMD ["pnpm", "run", "start"]
