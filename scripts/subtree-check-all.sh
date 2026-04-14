#!/usr/bin/env bash
set -euo pipefail

CONFIG_FILE="${1:-scripts/subtrees.conf}"

if [[ ! -f "$CONFIG_FILE" ]]; then
  echo "Config file not found: $CONFIG_FILE"
  exit 1
fi

while IFS='|' read -r NAME URL BRANCH PREFIX; do
  [[ -z "${NAME// }" ]] && continue
  [[ "$NAME" =~ ^# ]] && continue

  echo
  echo "=================================================="
  echo "Checking subtree: $NAME"
  echo "=================================================="

  ./scripts/subtree-check.sh "$NAME" "$URL" "$BRANCH" "$PREFIX" || true
done < "$CONFIG_FILE"