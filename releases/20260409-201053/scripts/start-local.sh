#!/bin/bash

set -e

echo "🚀 Starting LOCAL environment..."

docker compose \
  --env-file .env.local \
  -f infrastructure/docker/docker-compose.yml \
  up -d --build --force-recreate

echo "✅ LOCAL environment started"