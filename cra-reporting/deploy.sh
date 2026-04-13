#!/bin/bash
set -e

# ─── CRA Reporting Production Deployment Script ───
# Run this on your VPS after:
#   1. Pointing your domain DNS A record to this server's IP
#   2. Copying .env.prod.example → .env.prod and filling in values
#   3. Replacing YOURDOMAIN.COM in nginx/nginx.conf with your actual domain

DOMAIN="${1:?Usage: ./deploy.sh your.domain.com}"
ENV_FILE=".env.prod"

if [ ! -f "$ENV_FILE" ]; then
  echo "ERROR: $ENV_FILE not found. Copy .env.prod.example → .env.prod and fill in values."
  exit 1
fi

echo "=== Step 1: Replace domain in nginx config ==="
sed -i "s/YOURDOMAIN.COM/$DOMAIN/g" nginx/nginx.conf
echo "Domain set to: $DOMAIN"

echo ""
echo "=== Step 2: Start DB + backend + frontend (no SSL yet) ==="
# Temporarily start without nginx to get the cert first
docker compose -f docker-compose.prod.yml --env-file "$ENV_FILE" up -d cra-reporting-db cra-reporting-backend cra-reporting-frontend

echo ""
echo "=== Step 3: Get SSL certificate from Let's Encrypt ==="
mkdir -p nginx/certs
docker run --rm \
  -v "$(pwd)/nginx/certs:/etc/letsencrypt" \
  -v "$(pwd)/certbot-webroot:/var/www/certbot" \
  -p 80:80 \
  certbot/certbot certonly \
    --standalone \
    --non-interactive \
    --agree-tos \
    --email "admin@$DOMAIN" \
    -d "$DOMAIN"

echo ""
echo "=== Step 4: Start all services (including nginx with SSL) ==="
docker compose -f docker-compose.prod.yml --env-file "$ENV_FILE" up -d

echo ""
echo "=== Step 5: Run Prisma DB push ==="
sleep 5
docker exec cra-reporting-backend npx prisma db push

echo ""
echo "=== Done! ==="
echo "Your site is live at: https://$DOMAIN"
echo ""
echo "Default admin login:"
echo "  Email:    admin@cra-reporting.local"
echo "  Password: password"
echo ""
echo "⚠  IMPORTANT: Change the default admin password after first login!"
