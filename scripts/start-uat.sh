#!/bin/bash

set -e

echo "🚀 Starting UAT environment..."

docker compose \
  --env-file .env.uat \
  -f infrastructure/docker/docker-compose.yml \
  up -d --build --force-recreate

echo "✅ UAT environment started"