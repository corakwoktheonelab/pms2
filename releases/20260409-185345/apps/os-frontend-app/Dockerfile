FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY docker-entrypoint.d/40-generate-runtime-services-config.sh /docker-entrypoint.d/40-generate-runtime-services-config.sh
COPY . /usr/share/nginx/html
RUN chmod +x /docker-entrypoint.d/40-generate-runtime-services-config.sh
EXPOSE 80
