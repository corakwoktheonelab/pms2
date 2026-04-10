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

RUN --mount=type=cache,target=/root/.npm \
    npm install --legacy-peer-deps

COPY . .

RUN npm run build
RUN chmod +x /app/entrypoint.sh

EXPOSE 41001

ENV NODE_ENV=production
ENV PORT=41001
ENV NEXT_PUBLIC_BACKEND_URL=

CMD ["/app/entrypoint.sh"]
