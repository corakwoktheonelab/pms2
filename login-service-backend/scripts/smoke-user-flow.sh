#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${1:-http://127.0.0.1:39998}"

login_resp=$(curl -sS -X POST "$BASE_URL/api/auth/login" \
  -H 'Content-Type: application/json' \
  -d '{"companyCode":"ECTEST","account":"corakwok.theonelab@gmail.com","password":"password"}')

token=$(node -e "const r=JSON.parse(process.argv[1]); process.stdout.write(r.token||'');" "$login_resp")
if [[ -z "$token" ]]; then
  echo "LOGIN_FAILED: $login_resp"
  exit 1
fi

echo "LOGIN_OK"

project_list=$(curl -sS -H "Authorization: Bearer $token" "$BASE_URL/api/tenant/projects")
echo "PROJECT_LIST_OK"

project_create=$(curl -sS -X POST "$BASE_URL/api/tenant/projects" \
  -H "Authorization: Bearer $token" \
  -H 'Content-Type: application/json' \
  -d '{"prfId":null,"projectStatusId":null}')
project_id=$(node -e "const r=JSON.parse(process.argv[1]); process.stdout.write(r.id||'');" "$project_create")
if [[ -z "$project_id" ]]; then
  echo "PROJECT_CREATE_FAILED: $project_create"
  exit 1
fi

echo "PROJECT_CREATE_OK:$project_id"

prf_create=$(curl -sS -X POST "$BASE_URL/api/tenant/prf" \
  -H "Authorization: Bearer $token" \
  -H 'Content-Type: application/json' \
  -d '{"title":"Simulated PRF","description":"smoke flow"}')
prf_id=$(node -e "const r=JSON.parse(process.argv[1]); process.stdout.write(r.id||'');" "$prf_create")
if [[ -z "$prf_id" ]]; then
  echo "PRF_CREATE_FAILED: $prf_create"
  exit 1
fi

echo "PRF_CREATE_OK:$prf_id"

test_create=$(curl -sS -X POST "$BASE_URL/api/tenant/test-cases" \
  -H "Authorization: Bearer $token" \
  -H 'Content-Type: application/json' \
  -d "{\"projectId\":\"$project_id\"}")
test_id=$(node -e "const r=JSON.parse(process.argv[1]); process.stdout.write(r.id||'');" "$test_create")
if [[ -z "$test_id" ]]; then
  echo "TEST_CREATE_FAILED: $test_create"
  exit 1
fi

echo "TEST_CREATE_OK:$test_id"

doc_create=$(curl -sS -X POST "$BASE_URL/api/tenant/documents" \
  -H "Authorization: Bearer $token" \
  -H 'Content-Type: application/json' \
  -d "{\"name\":\"smoke-report.txt\",\"entityType\":\"test_case\",\"entityId\":\"$test_id\",\"description\":\"smoke doc\"}")
doc_id=$(node -e "const r=JSON.parse(process.argv[1]); process.stdout.write(r.id||'');" "$doc_create")
if [[ -z "$doc_id" ]]; then
  echo "DOC_CREATE_FAILED: $doc_create"
  exit 1
fi

echo "DOC_CREATE_OK:$doc_id"

event_post=$(curl -sS -X POST "$BASE_URL/api/os/event-logs" \
  -H "Authorization: Bearer $token" \
  -H 'Content-Type: application/json' \
  -d '{"events":[{"level":"info","category":"smoke","message":"operation simulation"}]}')

echo "EVENT_POST_OK"

event_get=$(curl -sS -H "Authorization: Bearer $token" "$BASE_URL/api/os/event-logs")
echo "EVENT_GET_OK"

echo "SIM_DONE"
