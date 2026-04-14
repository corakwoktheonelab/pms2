# subtree-check.sh - Check for updates in a git subtree remote
#!/usr/bin/env bash
set -euo pipefail
# to do the patch 
# 1. git status clean
# 2. subtree-check
# 3. subtree-diff-summary
#4. ONLY if diff exists → subtree pull
# Usage:
#   ./scripts/subtree-check.sh <remote_name> <remote_url> <branch> <prefix>
#
# Example:
#   ./scripts/subtree-check.sh microservices http://10.14.1.14:3003/THEONE-Microservices/CRA-Reporting.git main services/cra-reporting
#
# Or:
#   ./scripts/subtree-check.sh microservices http://10.14.1.14:3003/THEONE-Microservices/System-Monitor.git dev services/system-monitor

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

CURRENT_BRANCH="$(git rev-parse --abbrev-ref HEAD)"

echo "== Subtree upstream check =="
echo "Current branch : $CURRENT_BRANCH"
echo "Remote name    : $REMOTE_NAME"
echo "Remote url     : $REMOTE_URL"
echo "Remote branch  : $REMOTE_BRANCH"
echo "Prefix         : $PREFIX"
echo

# Ensure clean working tree
if [[ "${FORCE:-false}" != "true" ]]; then
  if ! git diff --quiet || ! git diff --cached --quiet; then
    echo "Error: working tree is not clean. Use FORCE=true to override."
    exit 1
  fi
fi

# Add remote if missing, otherwise update URL
if git remote get-url "$REMOTE_NAME" >/dev/null 2>&1; then
  git remote set-url "$REMOTE_NAME" "$REMOTE_URL"
else
  git remote add "$REMOTE_NAME" "$REMOTE_URL"
fi

echo "Fetching latest from $REMOTE_NAME/$REMOTE_BRANCH ..."
git fetch "$REMOTE_NAME" "$REMOTE_BRANCH" --quiet

UPSTREAM_REF="FETCH_HEAD"

echo
echo "Latest upstream commit:"
git log -1 --oneline "$UPSTREAM_REF"
echo

# This is the key check:
# Compare current subtree folder with upstream tree.
# If diff exists, upstream likely has updates or content drift exists.
if git diff --quiet "$UPSTREAM_REF" -- "$PREFIX"; then
  echo "No detected differences for subtree prefix: $PREFIX"
  echo "Result: subtree appears up to date."
else
  echo "Differences detected for subtree prefix: $PREFIX"
  echo "Result: upstream updates or local subtree drift exists."
  echo
  echo "Changed files preview:"
  git diff --name-status "$UPSTREAM_REF" -- "$PREFIX" | sed -n '1,50p'
fi