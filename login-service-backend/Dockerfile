# LIMS Backend Dockerfile
FROM node:20-alpine

WORKDIR /app

RUN apk add --no-cache docker-cli git tar

COPY package*.json ./
RUN npm install

COPY . .

# Generate Prisma clients
RUN npx prisma generate --schema prisma/central.schema.prisma && \
    npx prisma generate --schema prisma/tenant.schema.prisma

# Build the app (nest build + postbuild copy of generated & templates)
RUN npm run build

ENV PORT=39999
EXPOSE 39999

CMD ["npm", "run", "start:prod"]
