FROM node:20-alpine

WORKDIR /app

COPY package*.json ./

RUN npm install --legacy-peer-deps

COPY . .

RUN npm run build
RUN chmod +x /app/entrypoint.sh

EXPOSE 41001

ENV NODE_ENV=production
ENV PORT=41001
ENV NEXT_PUBLIC_BACKEND_URL=http://tenant-management-backend:31001

CMD ["/app/entrypoint.sh"]
