FROM node:20-alpine
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm install --production
COPY public ./public
COPY server.js ./server.js
EXPOSE 41004
CMD ["npm", "start"]
