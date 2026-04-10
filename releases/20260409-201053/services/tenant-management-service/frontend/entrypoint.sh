#!/bin/sh
set -eu

RUNTIME_BACKEND_URL="${RUNTIME_BACKEND_URL:-${NEXT_PUBLIC_BACKEND_URL:-}}"
mkdir -p /app/public
if [ -n "${RUNTIME_BACKEND_URL}" ] &&
   ! printf '%s' "${RUNTIME_BACKEND_URL}" | grep -Eq '://(localhost|127\.0\.0\.1)(:|/|$)'
then
  cat > /app/public/runtime-config.js <<EOF
window.__TENANT_MGMT_CONFIG__ = { backendUrl: "${RUNTIME_BACKEND_URL}" };
EOF
else
  cat > /app/public/runtime-config.js <<'EOF'
window.__TENANT_MGMT_CONFIG__ = {};
EOF
fi

exec npm start
