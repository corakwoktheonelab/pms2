#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
DOCKER_DIR="$(cd -- "$SCRIPT_DIR/.." && pwd)"
COMPOSE_FILE="$DOCKER_DIR/docker-compose.yml"
ENV_FILE="$(cd -- "$DOCKER_DIR/../.." && pwd)/.env"
TAIL_LINES="${TAIL_LINES:-200}"
FOLLOW="true"
SERVICES=()

print_usage() {
  printf '%s\n' \
    'Usage:' \
    '  ./docker/scripts/logs-follow.sh [options] [service ...]' \
    '' \
    'Options:' \
    '  --tail N      Show the latest N log lines per service. Default: 200' \
    '  --no-follow   Print the latest logs only, then exit' \
    '  -h, --help    Show this help text' \
    '' \
    'Examples:' \
    '  ./docker/scripts/logs-follow.sh' \
    '  ./docker/scripts/logs-follow.sh login-service-backend' \
    '  ./docker/scripts/logs-follow.sh os_auth_login_service_backend' \
    '  ./docker/scripts/logs-follow.sh --tail 50 tenant_00003_db'
}

normalize_service_name() {
  case "$1" in
    os_auth_redis) echo "redis" ;;
    os_auth_central_db) echo "central_db" ;;
    os_auth_tenant_00001_db) echo "tenant_00001_db" ;;
    os_auth_tenant_00002_db) echo "tenant_00002_db" ;;
    os_auth_tenant_00003_db) echo "tenant_00003_db" ;;
    os_auth_login_service_backend) echo "login-service-backend" ;;
    os_auth_pgadmin) echo "pgadmin" ;;
    *) echo "$1" ;;
  esac
}

while (($# > 0)); do
  case "$1" in
    --tail)
      if (($# < 2)); then
        echo "Missing value for --tail" >&2
        exit 1
      fi
      TAIL_LINES="$2"
      shift 2
      ;;
    --no-follow)
      FOLLOW="false"
      shift
      ;;
    -h|--help)
      print_usage
      exit 0
      ;;
    *)
      SERVICES+=("$(normalize_service_name "$1")")
      shift
      ;;
  esac
done

if ! command -v docker >/dev/null 2>&1; then
  echo "docker is not installed or not in PATH" >&2
  exit 1
fi

if ! docker info >/dev/null 2>&1; then
  echo "Docker daemon is not running. Start Docker Desktop first." >&2
  exit 1
fi

if [[ ! -f "$COMPOSE_FILE" ]]; then
  echo "Compose file not found: $COMPOSE_FILE" >&2
  exit 1
fi

if [[ ! -f "$ENV_FILE" ]]; then
  echo "Root env file not found: $ENV_FILE" >&2
  exit 1
fi

cd "$DOCKER_DIR"

if ((${#SERVICES[@]} == 0)); then
  while IFS= read -r service; do
    [[ -n "$service" ]] && SERVICES+=("$service")
  done < <(docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" config --services)
fi

CMD=(docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" logs "--tail=$TAIL_LINES")
if [[ "$FOLLOW" == "true" ]]; then
  CMD+=(-f)
fi
CMD+=("${SERVICES[@]}")

exec "${CMD[@]}"
