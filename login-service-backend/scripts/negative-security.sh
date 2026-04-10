#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${1:-http://127.0.0.1:39998}"

LOGIN_COMPANY_CODE="${LOGIN_COMPANY_CODE:-ECTEST}"
LOGIN_ACCOUNT="${LOGIN_ACCOUNT:-corakwok.theonelab@gmail.com}"
LOGIN_PASSWORD="${LOGIN_PASSWORD:-password}"

LOGIN_JSON='{"companyCode":"'"$LOGIN_COMPANY_CODE"'","account":"'"$LOGIN_ACCOUNT"'","password":"'"$LOGIN_PASSWORD"'"}'

login_resp=$(curl -sS -X POST "$BASE_URL/api/auth/login" \
  -H 'Content-Type: application/json' \
  -d "$LOGIN_JSON")

base_payload=$(node -e "
const body = JSON.parse(process.argv[1]);
if (!body.token) {
  process.stderr.write('LOGIN_FAILED:' + JSON.stringify(body));
  process.exit(1);
}
const parts = body.token.split('.');
if (parts.length !== 3) {
  process.stderr.write('LOGIN_TOKEN_INVALID_FORMAT');
  process.exit(1);
}
const payload = JSON.parse(Buffer.from(parts[1], 'base64').toString('utf8'));
if (!payload.companyCode) {
  process.stderr.write('LOGIN_TOKEN_MISSING_COMPANY_CODE');
  process.exit(1);
}
if (!payload.tenantCode) {
  process.stderr.write('LOGIN_TOKEN_MISSING_TENANT_CODE');
  process.exit(1);
}
process.stdout.write(JSON.stringify(payload));
" "$login_resp")

if [[ -z "$base_payload" ]]; then
  echo "FAILED_TO_BUILD_BASE_PAYLOAD"
  exit 1
fi

echo "LOGIN_OK"

build_token() {
  local patch_json="${1:-}"
  if [[ -z "$patch_json" ]]; then
    patch_json='{}'
  fi
  node -e "
const payload = JSON.parse(process.argv[1]);
const patch = JSON.parse(process.argv[2]);
Object.assign(payload, patch);
payload.iat = Math.floor(Date.now() / 1000);
const header = { alg: 'HS256', typ: 'JWT' };
const toB64Url = (obj) => Buffer.from(JSON.stringify(obj))
  .toString('base64')
  .replace(/=/g, '')
  .replace(/\+/g, '-')
  .replace(/\//g, '_');
process.stdout.write(toB64Url(header) + '.' + toB64Url(payload) + '.sig');
" "$base_payload" "$patch_json"
}

request_status() {
  local token="$1"
  local method="$2"
  local endpoint="$3"
  local tenant_header="${4:-}"
  local body="${5:-}"

  local args=(-sS -o /dev/null -w '%{http_code}' -X "$method" "$BASE_URL$endpoint" -H "Authorization: Bearer $token")

  if [[ -n "$tenant_header" ]]; then
    args+=(-H "x-tenant-code: $tenant_header")
  fi

  if [[ -n "$body" ]]; then
    args+=(-H 'Content-Type: application/json' -d "$body")
  fi

  curl "${args[@]}"
}

assert_status() {
  local name="$1"
  local expected="$2"
  local actual="$3"

  if [[ "$actual" != "$expected" ]]; then
    echo "FAIL:$name expected=$expected got=$actual"
    exit 1
  fi

  echo "PASS:$name status=$actual"
}

no_permission_token=$(build_token '{"permissions":[]}')
no_permission_status=$(request_status "$no_permission_token" GET '/api/tenant/projects')
assert_status 'deny:no-permission' '403' "$no_permission_status"

header_mismatch_token=$(build_token '{"permissions":["lims:project:read"]}')
header_mismatch_status=$(request_status "$header_mismatch_token" GET '/api/tenant/projects' 'WRONGTENANT')
assert_status 'deny:header-tenant-mismatch' '403' "$header_mismatch_status"

tenant_scope_mismatch_token=$(build_token '{"companyCode":"WRONGTENANT","permissions":["lims:project:read"]}')
tenant_scope_mismatch_status=$(request_status "$tenant_scope_mismatch_token" GET '/api/tenant/projects')
assert_status 'deny:token-tenant-scope-mismatch' '403' "$tenant_scope_mismatch_status"

missing_tenant_token=$(build_token '{"tenantCode":"","permissions":["lims:project:read"]}')
missing_tenant_status=$(request_status "$missing_tenant_token" GET '/api/tenant/projects')
assert_status 'deny:missing-tenant-code' '403' "$missing_tenant_status"

echo 'NEGATIVE_SECURITY_DONE'