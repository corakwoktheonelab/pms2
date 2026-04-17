FROM nginx:alpine
COPY apps/os-frontend-app/nginx.conf /etc/nginx/conf.d/default.conf
COPY apps/os-frontend-app/docker-entrypoint.d/40-generate-runtime-services-config.sh /docker-entrypoint.d/40-generate-runtime-services-config.sh
COPY . /usr/share/nginx/html
RUN chmod +x /docker-entrypoint.d/40-generate-runtime-services-config.sh
EXPOSE 80
