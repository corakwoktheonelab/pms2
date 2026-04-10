#!/bin/bash

set -e

echo "🚀 Starting DEV environment (10.14.1.26)..."

docker compose \
  --env-file .env.dev \
  -f infrastructure/docker/docker-compose.yml \
  up -d --build --force-recreate

echo "✅ DEV environment started"
