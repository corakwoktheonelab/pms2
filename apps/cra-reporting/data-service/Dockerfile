FROM node:20-alpine

WORKDIR /app

RUN apk add --no-cache openssl

COPY package*.json ./
RUN pnpminstall

COPY . .

RUN pnpmrun build

EXPOSE 32005

ENV NODE_ENV=production
ENV PORT=32005

CMD ["npm", "run", "start:prod"]
