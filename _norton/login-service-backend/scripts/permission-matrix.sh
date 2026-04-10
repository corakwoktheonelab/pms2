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
  local permissions_json="$1"
  node -e "
const payload = JSON.parse(process.argv[1]);
payload.permissions = JSON.parse(process.argv[2]);
payload.iat = Math.floor(Date.now() / 1000);
const header = { alg: 'HS256', typ: 'JWT' };
const toB64Url = (obj) => Buffer.from(JSON.stringify(obj))
  .toString('base64')
  .replace(/=/g, '')
  .replace(/\+/g, '-')
  .replace(/\//g, '_');
process.stdout.write(toB64Url(header) + '.' + toB64Url(payload) + '.sig');
" "$base_payload" "$permissions_json"
}

request_status() {
  local token="$1"
  local method="$2"
  local endpoint="$3"
  local body="${4:-}"

  if [[ -n "$body" ]]; then
    curl -sS -o /dev/null -w '%{http_code}' -X "$method" "$BASE_URL$endpoint" \
      -H "Authorization: Bearer $token" \
      -H 'Content-Type: application/json' \
      -d "$body"
  else
    curl -sS -o /dev/null -w '%{http_code}' -X "$method" "$BASE_URL$endpoint" \
      -H "Authorization: Bearer $token"
  fi
}

assert_deny() {
  local name="$1"
  local method="$2"
  local endpoint="$3"
  local body="${4:-}"
  local token
  local status

  token=$(build_token '["lims:unrelated:read"]')
  status=$(request_status "$token" "$method" "$endpoint" "$body")

  if [[ "$status" != "403" ]]; then
    echo "FAIL:DENY:$name expected=403 got=$status"
    exit 1
  fi

  echo "PASS:DENY:$name"
}

assert_allow() {
  local name="$1"
  local method="$2"
  local endpoint="$3"
  local allow_permissions_json="$4"
  local body="${5:-}"
  local token
  local status

  token=$(build_token "$allow_permissions_json")
  status=$(request_status "$token" "$method" "$endpoint" "$body")

  if [[ "$status" == "403" ]]; then
    echo "FAIL:ALLOW:$name expected!=403 got=403 perms=$allow_permissions_json"
    exit 1
  fi

  echo "PASS:ALLOW:$name status=$status"
}

project_seed_token=$(build_token '["lims:project:write"]')
project_seed_resp=$(curl -sS -X POST "$BASE_URL/api/tenant/projects" \
  -H "Authorization: Bearer $project_seed_token" \
  -H 'Content-Type: application/json' \
  -d '{"prfId":null,"projectStatusId":null}')

project_id=$(node -e "const r=JSON.parse(process.argv[1]); process.stdout.write(r.id||'');" "$project_seed_resp")
if [[ -z "$project_id" ]]; then
  echo "SEED_PROJECT_FAILED:$project_seed_resp"
  exit 1
fi

prf_seed_token=$(build_token '["lims:prf:write"]')
prf_seed_resp=$(curl -sS -X POST "$BASE_URL/api/tenant/prf" \
  -H "Authorization: Bearer $prf_seed_token" \
  -H 'Content-Type: application/json' \
  -d '{"title":"Permission Matrix PRF","description":"seed"}')

prf_id=$(node -e "const r=JSON.parse(process.argv[1]); process.stdout.write(r.id||'');" "$prf_seed_resp")
if [[ -z "$prf_id" ]]; then
  echo "SEED_PRF_FAILED:$prf_seed_resp"
  exit 1
fi

test_seed_token=$(build_token '["lims:test:write"]')
test_seed_resp=$(curl -sS -X POST "$BASE_URL/api/tenant/test-cases" \
  -H "Authorization: Bearer $test_seed_token" \
  -H 'Content-Type: application/json' \
  -d "{\"projectId\":\"$project_id\"}")

test_id=$(node -e "const r=JSON.parse(process.argv[1]); process.stdout.write(r.id||'');" "$test_seed_resp")
if [[ -z "$test_id" ]]; then
  echo "SEED_TEST_FAILED:$test_seed_resp"
  exit 1
fi

doc_seed_token=$(build_token '["lims:document:write"]')
doc_seed_resp=$(curl -sS -X POST "$BASE_URL/api/tenant/documents" \
  -H "Authorization: Bearer $doc_seed_token" \
  -H 'Content-Type: application/json' \
  -d "{\"name\":\"permission-matrix.txt\",\"entityType\":\"test_case\",\"entityId\":\"$test_id\",\"description\":\"seed\"}")

doc_id=$(node -e "const r=JSON.parse(process.argv[1]); process.stdout.write(r.id||'');" "$doc_seed_resp")
if [[ -z "$doc_id" ]]; then
  echo "SEED_DOCUMENT_FAILED:$doc_seed_resp"
  exit 1
fi

echo "SEED_OK project=$project_id prf=$prf_id test=$test_id doc=$doc_id"

# Project permission checks
assert_deny "project:list" GET "/api/tenant/projects"
assert_allow "project:list exact" GET "/api/tenant/projects" '["lims:project:read"]'
assert_allow "project:list wildcard" GET "/api/tenant/projects" '["lims:project:*"]'

assert_deny "project:update" PATCH "/api/tenant/projects/$project_id" '{"name":"matrix-update"}'
assert_allow "project:update exact" PATCH "/api/tenant/projects/$project_id" '["lims:project:update"]' '{"name":"matrix-update"}'

# PRF permission checks
assert_deny "prf:status" PATCH "/api/tenant/prf/$prf_id/status" '{"status":"submitted"}'
assert_allow "prf:status exact" PATCH "/api/tenant/prf/$prf_id/status" '["lims:prf:submit"]' '{"status":"submitted"}'
assert_allow "prf:delete lims:*" DELETE "/api/tenant/prf/$prf_id" '["lims:*"]'

# Test case permission checks
assert_deny "test:list" GET "/api/tenant/test-cases?projectId=$project_id"
assert_allow "test:list exact" GET "/api/tenant/test-cases?projectId=$project_id" '["lims:test:read"]'
assert_allow "test:update wildcard" PATCH "/api/tenant/test-cases/$test_id/status" '["lims:test:*"]' '{"status":"in_progress"}'

# Document permission checks
assert_deny "document:list" GET "/api/tenant/documents?entityType=test_case&entityId=$test_id"
assert_allow "document:list exact" GET "/api/tenant/documents?entityType=test_case&entityId=$test_id" '["lims:document:read"]'
assert_allow "document:delete super" DELETE "/api/tenant/documents/$doc_id" '["*"]'

echo "MATRIX_DONE"