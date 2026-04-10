FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev
COPY server.js ./server.js
COPY public ./public
EXPOSE 41003
CMD ["npm", "start"]
