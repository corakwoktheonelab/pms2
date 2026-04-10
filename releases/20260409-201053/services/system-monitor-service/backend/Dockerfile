FROM node:20-alpine
WORKDIR /app
ENV NPM_CONFIG_AUDIT=false
ENV NPM_CONFIG_FUND=false
ENV NPM_CONFIG_UPDATE_NOTIFIER=false
ENV NPM_CONFIG_FETCH_RETRIES=5
ENV NPM_CONFIG_FETCH_RETRY_FACTOR=2
ENV NPM_CONFIG_FETCH_RETRY_MINTIMEOUT=20000
ENV NPM_CONFIG_FETCH_RETRY_MAXTIMEOUT=120000
COPY package*.json ./
RUN apk add --no-cache openssh-client
RUN --mount=type=cache,target=/root/.npm \
    npm install --omit=dev
COPY src ./src
COPY scripts ./scripts
EXPOSE 31003
CMD ["npm", "start"]
