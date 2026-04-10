#!/usr/bin/env bash
set -euo pipefail

BACKEND_URL="${BACKEND_URL:-http://127.0.0.1:31006}"
DOC_CODE="${DOC_CODE:-p2-d4-art14-notification}"
JWT_SECRET="${JWT_SECRET:-}"

if [[ -z "$JWT_SECRET" ]]; then
  JWT_SECRET="$(node -e "console.log(require('/home/theone/apps/services.json').jwt.secret)")"
fi

make_token() {
  local company_code="$1"
  local email="$2"
  node -e "const jwt=require('jsonwebtoken');const s=process.argv[1];const cc=process.argv[2];const em=process.argv[3];console.log(jwt.sign({sub:'smoke-user',email:em,companyCode:cc,accountType:'tenant_admin'}, s, {expiresIn:'15m'}));" "$JWT_SECRET" "$company_code" "$email"
}

ONE_TOKEN="$(make_token ONE smoke-one@tenant.com)"
TENANT_C_TOKEN="$(make_token TENANT_C smoke-c@tenant.com)"
MARKER="SMOKE_$(date +%s)"

echo "[1/4] Health check"
HEALTH_RESPONSE="$(curl -fsS "$BACKEND_URL/health")"
echo "$HEALTH_RESPONSE" | grep -q '"status":"ok"'

echo "[2/4] Save state as ONE"
PUT_BODY="{\"docTitle\":\"P2-D4 Article 14 ENISA/CSIRT 通報範本\",\"schemaVersion\":1,\"payload\":{\"smoke_marker\":{\"t\":\"value\",\"v\":\"$MARKER\"},\"name:owner:2\":{\"t\":\"value\",\"v\":\"Smoke Automation\"}}}"
PUT_RESPONSE="$(curl -fsS -X PUT -H "Authorization: Bearer $ONE_TOKEN" -H 'Content-Type: application/json' "$BACKEND_URL/api/forms/$DOC_CODE/state" -d "$PUT_BODY")"
echo "$PUT_RESPONSE" | grep -q '"success":true'

echo "[3/4] Read state as ONE"
GET_ONE_RESPONSE="$(curl -fsS -H "Authorization: Bearer $ONE_TOKEN" "$BACKEND_URL/api/forms/$DOC_CODE/state")"
echo "$GET_ONE_RESPONSE" | grep -q "$MARKER"

echo "[4/4] Cross-tenant isolation check (TENANT_C)"
GET_C_RESPONSE="$(curl -fsS -H "Authorization: Bearer $TENANT_C_TOKEN" "$BACKEND_URL/api/forms/$DOC_CODE/state")"
if echo "$GET_C_RESPONSE" | grep -q "$MARKER"; then
  echo "FAIL: marker leaked across tenants"
  exit 2
fi

echo "PASS: health + save/load + isolation"
echo "marker=$MARKER"
