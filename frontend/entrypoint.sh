#!/bin/sh
set -eu

RUNTIME_BACKEND_URL="${RUNTIME_BACKEND_URL:-${NEXT_PUBLIC_BACKEND_URL:-}}"

mkdir -p /app/public
cat > /app/public/runtime-config.js <<EOF
window.__TENANT_MGMT_CONFIG__ = { backendUrl: "${RUNTIME_BACKEND_URL}" };
EOF

exec npm start
