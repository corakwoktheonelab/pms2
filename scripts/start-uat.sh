#!/usr/bin/env bash

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

exec "$SCRIPT_DIR/deploy-uat-safe.sh" \
  --app-dir "$APP_DIR" \
  --env-file "$APP_DIR/.env.uat" \
  --role all
