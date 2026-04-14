#!/usr/bin/env bash
set -euo pipefail

# Usage:
#   ./scripts/subtree-update-safe.sh <remote_name> <remote_url> <branch> <prefix> [--squash]
#
# Example:
#   ./scripts/subtree-update-safe.sh microservices http://10.14.1.14:3003/THEONE-Microservices/CRA-Reporting.git main services/cra-reporting --squash

REMOTE_NAME="${1:-microservices}"
REMOTE_URL="${2:-}"
REMOTE_BRANCH="${3:-main}"
PREFIX="${4:-}"
SQUASH_FLAG="${5:-}"

if [[ -z "$REMOTE_URL" || -z "$PREFIX" ]]; then
  echo "Usage: $0 <remote_name> <remote_url> <branch> <prefix> [--squash]"
  exit 1
fi

if ! git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  echo "Error: not inside a git repo"
  exit 1
fi

CURRENT_BRANCH="$(git rev-parse --abbrev-ref HEAD)"

if ! git diff --quiet || ! git diff --cached --quiet; then
  echo "Error: working tree is not clean. Commit or stash first."
  exit 1
fi

if git remote get-url "$REMOTE_NAME" >/dev/null 2>&1; then
  git remote set-url "$REMOTE_NAME" "$REMOTE_URL"
else
  git remote add "$REMOTE_NAME" "$REMOTE_URL"
fi

git fetch "$REMOTE_NAME" "$REMOTE_BRANCH" --quiet

echo "About to update subtree:"
echo "  branch : $CURRENT_BRANCH"
echo "  remote : $REMOTE_NAME"
echo "  url    : $REMOTE_URL"
echo "  source : $REMOTE_BRANCH"
echo "  prefix : $PREFIX"
echo

if [[ "$SQUASH_FLAG" == "--squash" ]]; then
  git subtree pull --prefix="$PREFIX" "$REMOTE_NAME" "$REMOTE_BRANCH" --squash
else
  git subtree pull --prefix="$PREFIX" "$REMOTE_NAME" "$REMOTE_BRANCH"
fi

echo
echo "Subtree update completed."
git status --short
