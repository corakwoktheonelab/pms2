#!/bin/bash

set -euo pipefail

echo "🔧 Generating Prisma clients..."

pnpm --dir packages/prisma prisma:generate:central
pnpm --dir packages/prisma prisma:generate:tenant

echo "📦 Installing dependencies..."

pnpm install

COMPOSE=(docker compose --env-file .env.local -f infrastructure/docker/docker-compose.yml)

wait_for_container() {
  local container="$1"
  local timeout_sec="${2:-120}"
  local waited=0

  until docker inspect "$container" >/dev/null 2>&1; do
    if (( waited >= timeout_sec )); then
      echo "❌ Timed out waiting for container metadata: $container"
      return 1
    fi
    sleep 2
    waited=$((waited + 2))
  done
}

wait_for_healthy() {
  local container="$1"
  local timeout_sec="${2:-180}"
  local waited=0

  wait_for_container "$container" "$timeout_sec"

  while true; do
    local health
    local status
    health="$(docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}' "$container")"
    status="$(docker inspect -f '{{.State.Status}}' "$container")"

    if [[ "$status" != "running" ]]; then
      echo "❌ Container is not running: $container (status=$status)"
      docker logs --tail 80 "$container" || true
      return 1
    fi

    if [[ "$health" == "healthy" || "$health" == "none" ]]; then
      return 0
    fi

    if (( waited >= timeout_sec )); then
      echo "❌ Timed out waiting for healthy container: $container (health=$health)"
      docker logs --tail 80 "$container" || true
      return 1
    fi

    sleep 3
    waited=$((waited + 3))
  done
}

echo "🚀 Starting LOCAL environment (staged)..."

"${COMPOSE[@]}" up -d rabbitmq redis central_db tenant_00001_db tenant_00002_db tenant_00003_db

wait_for_healthy os_rabbitmq 180
wait_for_healthy os_auth_redis 120
wait_for_healthy os_auth_central_db 180

"${COMPOSE[@]}" up -d --build --force-recreate

wait_for_healthy os_auth_login_service_backend 420
wait_for_healthy os_auth_login_service_frontend 120

echo "✅ LOCAL environment started"
echo "   Login frontend:  http://localhost:4999"
echo "   Login backend:   http://localhost:3999"