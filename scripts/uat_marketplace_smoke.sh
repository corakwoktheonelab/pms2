#!/usr/bin/env bash

set -euo pipefail

UAT_VM1_HOST="${UAT_VM1_HOST:-10.14.1.22}"
UAT_VM2_HOST="${UAT_VM2_HOST:-10.14.1.21}"
UAT_ADMIN_FE_PORT="${UAT_ADMIN_FE_PORT:-41004}"
UAT_LOGIN_BACKEND_PORT="${UAT_LOGIN_BACKEND_PORT:-39999}"
UAT_CENTRAL_DB_URL="${UAT_CENTRAL_DB_URL:-postgresql://postgres:postgres@10.14.1.17:10000/central_db?sslmode=disable}"

REQUIRED_TABLES=(
  service_catalog_release
  service_installation
  service_runtime_allocation
  service_route_binding
  service_install_operation
  service_install_operation_log
)

tmp_dir="$(mktemp -d)"
trap 'rm -rf "$tmp_dir"' EXIT

info() {
  printf '[info] %s\n' "$*"
}

fail() {
  printf '[fail] %s\n' "$*" >&2
  exit 1
}

run_psql_scalar() {
  local sql="$1"
  if command -v psql >/dev/null 2>&1; then
    PGPASSWORD=postgres psql "$UAT_CENTRAL_DB_URL" -Atqc "$sql"
    return
  fi

  if command -v docker >/dev/null 2>&1; then
    docker run --rm --network host postgres:16-alpine \
      sh -lc "psql \"$UAT_CENTRAL_DB_URL\" -Atqc \"$sql\""
    return
  fi

  fail "Neither psql nor docker is available to query the central DB"
}

assert_http_code() {
  local url="$1"
  local expected="$2"
  local body_file="$3"
  local code

  code="$(curl -sS -o "$body_file" -w '%{http_code}' "$url" || true)"
  if [[ "$code" != "$expected" ]]; then
    printf '[debug] response from %s:\n' "$url" >&2
    cat "$body_file" >&2 || true
    fail "Expected HTTP ${expected} from ${url}, got ${code}"
  fi
}

assert_body_contains() {
  local file="$1"
  local pattern="$2"
  if ! grep -Fq "$pattern" "$file"; then
    printf '[debug] file content (%s):\n' "$file" >&2
    cat "$file" >&2 || true
    fail "Expected body to contain: ${pattern}"
  fi
}

info "Checking central DB marketplace tables"
for table_name in "${REQUIRED_TABLES[@]}"; do
  exists="$(run_psql_scalar "select to_regclass('public.${table_name}') is not null;")"
  [[ "$exists" == "t" ]] || fail "Missing central DB table: ${table_name}"
done

info "Checking marketplace preflight health"
health_body="${tmp_dir}/health-marketplace.json"
assert_http_code "http://${UAT_VM2_HOST}:${UAT_LOGIN_BACKEND_PORT}/health/marketplace" "200" "$health_body"
assert_body_contains "$health_body" '"ready":true'

info "Checking Service Installation frontend payload"
os_services_body="${tmp_dir}/os-services.html"
assert_http_code "http://${UAT_VM1_HOST}:${UAT_ADMIN_FE_PORT}/os-services.html" "200" "$os_services_body"
assert_body_contains "$os_services_body" 'operationMonitorModal'

info "Checking marketplace proxy routes exist and are auth-protected"
proxy_catalog_body="${tmp_dir}/proxy-catalog.json"
assert_http_code "http://${UAT_VM1_HOST}:${UAT_ADMIN_FE_PORT}/api/admin/service-marketplace/catalog/releases" "401" "$proxy_catalog_body"

proxy_installations_body="${tmp_dir}/proxy-installations.json"
assert_http_code "http://${UAT_VM1_HOST}:${UAT_ADMIN_FE_PORT}/api/admin/service-marketplace/installations" "401" "$proxy_installations_body"

proxy_operations_body="${tmp_dir}/proxy-operations.json"
assert_http_code "http://${UAT_VM1_HOST}:${UAT_ADMIN_FE_PORT}/api/admin/service-marketplace/installations/operations" "401" "$proxy_operations_body"

info "UAT marketplace smoke test passed"
