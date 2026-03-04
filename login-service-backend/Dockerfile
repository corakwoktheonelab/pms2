# LIMS Backend Dockerfile
FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install --legacy-peer-deps

COPY . .

# start:prod expects dist/main.js
RUN npm run build

EXPOSE 5002

CMD ["npm", "run", "start:prod"]
