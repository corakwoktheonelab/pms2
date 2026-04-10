FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY assets ./assets
COPY public ./public
COPY src ./src
COPY styles ./styles
COPY index.html ./index.html
COPY tsconfig.json ./tsconfig.json
COPY vite.config.ts ./vite.config.ts
RUN npm run build

FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev
COPY server.js ./server.js
COPY --from=build /app/dist ./dist
EXPOSE 41005
CMD ["npm", "start"]
