FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN apk add --no-cache openssh-client
RUN npm install --omit=dev
COPY src ./src
COPY scripts ./scripts
EXPOSE 31003
CMD ["npm", "start"]
