#!/usr/bin/env bash
###############################################################################
# start-uat-v2.sh — Quick wrapper to deploy all roles on the local machine
###############################################################################
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
ENV_FILE="${1:-.env.uat}"
IMAGE_TAG="${2:-$(date +%Y%m%d-%H%M%S)}"

echo "Starting UAT v2 full deploy from $APP_DIR"
echo "  env-file: $ENV_FILE"
echo "  image-tag: $IMAGE_TAG"

"$SCRIPT_DIR/deploy-uat-v2.sh" \
  --app-dir "$APP_DIR" \
  --env-file "$ENV_FILE" \
  --role all \
  --image-tag "$IMAGE_TAG" \
  --action deploy
