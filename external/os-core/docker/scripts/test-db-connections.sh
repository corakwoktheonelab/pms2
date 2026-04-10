#!/usr/bin/env bash
set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENV_FILE="${1:-$SCRIPT_DIR/../.env}"
CONNECT_TIMEOUT_SECONDS="${DB_TEST_TIMEOUT_SECONDS:-6}"

if [[ ! -f "$ENV_FILE" ]]; then
  echo "Env file not found: $ENV_FILE" >&2
  exit 2
fi

read_var_from_env_file() {
  local name="$1"
  awk -F'=' -v key="$name" '$1 == key { print substr($0, index($0, "=") + 1) }' "$ENV_FILE" | tail -n 1
}

resolve_var() {
  local name="$1"
  local value="${!name:-}"
  if [[ -n "$value" ]]; then
    echo "$value"
    return
  fi
  read_var_from_env_file "$name"
}

test_db() {
  local label="$1"
  local var_name="$2"
  local db_url

  db_url="$(resolve_var "$var_name")"
  if [[ -z "$db_url" ]]; then
    echo "[FAIL] $label: $var_name is empty"
    return 1
  fi

  local output
  if output="$(PGCONNECT_TIMEOUT="$CONNECT_TIMEOUT_SECONDS" timeout "${CONNECT_TIMEOUT_SECONDS}s" psql "$db_url" -v ON_ERROR_STOP=1 -Atqc "select 1;" 2>&1)"; then
    echo "[PASS] $label: connection OK"
    return 0
  fi

  echo "[FAIL] $label: $output"
  return 1
}

echo "Testing DB connections (timeout=${CONNECT_TIMEOUT_SECONDS}s, env=$ENV_FILE)"

failures=0
test_db "Central DB" "CENTRAL_DATABASE_URL" || failures=$((failures + 1))
test_db "Tenant A DB" "TENANT_A_DATABASE_URL" || failures=$((failures + 1))
test_db "Tenant B DB" "TENANT_B_DATABASE_URL" || failures=$((failures + 1))
test_db "Tenant C DB" "TENANT_C_DATABASE_URL" || failures=$((failures + 1))

if [[ "$failures" -gt 0 ]]; then
  echo "Connection test finished with $failures failure(s)."
  exit 1
fi

echo "Connection test finished successfully."
