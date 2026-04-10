FROM node:20-alpine

WORKDIR /app

RUN apk add --no-cache openssl

COPY package*.json ./
RUN npm install

COPY . .

RUN npm run build

EXPOSE 31005

ENV NODE_ENV=production
ENV PORT=31005

CMD ["npm", "run", "start:prod"]
