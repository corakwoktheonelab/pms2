# subtree-diff-summary.sh - Summarize differences between local subtree and remote
#!/usr/bin/env bash
set -euo pipefail

# Usage:
#   ./scripts/subtree-diff-summary.sh <remote_name> <remote_url> <branch> <prefix>
#
# Example:
#   ./scripts/subtree-diff-summary.sh microservices http://10.14.1.14:3003/THEONE-Microservices/CRA-Reporting.git main services/cra-reporting

REMOTE_NAME="${1:-microservices}"
REMOTE_URL="${2:-}"
REMOTE_BRANCH="${3:-main}"
PREFIX="${4:-}"

if [[ -z "$REMOTE_URL" || -z "$PREFIX" ]]; then
  echo "Usage: $0 <remote_name> <remote_url> <branch> <prefix>"
  exit 1
fi

if ! git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  echo "Error: not inside a git repo"
  exit 1
fi

if git remote get-url "$REMOTE_NAME" >/dev/null 2>&1; then
  git remote set-url "$REMOTE_NAME" "$REMOTE_URL"
else
  git remote add "$REMOTE_NAME" "$REMOTE_URL"
fi

git fetch "$REMOTE_NAME" "$REMOTE_BRANCH" --quiet
UPSTREAM_REF="FETCH_HEAD"

echo "== Upstream latest =="
git log -1 --decorate --oneline "$UPSTREAM_REF"
echo

echo "== File-level diff summary for prefix: $PREFIX =="
git diff --stat "$UPSTREAM_REF" -- "$PREFIX" || true
echo

echo "== Changed files =="
git diff --name-status "$UPSTREAM_REF" -- "$PREFIX" || true
echo

echo "== Upstream recent commits =="
git log --oneline --decorate -n 15 "$UPSTREAM_REF"
