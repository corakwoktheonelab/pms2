#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

usage() {
  cat <<'EOF'
Usage:
  scripts/microservice-subtree.sh <pull|push|split> <cra-reporting|system-monitor> [branch]

Defaults:
  cra-reporting  -> remote=cra-reporting-remote, prefix=cra-reporting, branch=dev
  system-monitor -> remote=system-monitor-remote, prefix=System-Monitor, branch=main

Examples:
  scripts/microservice-subtree.sh pull cra-reporting
  scripts/microservice-subtree.sh push system-monitor
  scripts/microservice-subtree.sh split cra-reporting dev
EOF
}

if [[ $# -lt 2 || $# -gt 3 ]]; then
  usage
  exit 1
fi

action="$1"
service="$2"
branch="${3:-}"

case "$service" in
  cra-reporting)
    remote="cra-reporting-remote"
    prefix="cra-reporting"
    default_branch="dev"
    ;;
  system-monitor)
    remote="system-monitor-remote"
    prefix="System-Monitor"
    default_branch="main"
    ;;
  *)
    echo "Unknown service: $service" >&2
    usage
    exit 1
    ;;
esac

branch="${branch:-$default_branch}"

cd "$ROOT_DIR"

if ! git remote get-url "$remote" >/dev/null 2>&1; then
  echo "Missing git remote: $remote" >&2
  exit 1
fi

if [[ ! -d "$prefix" ]]; then
  echo "Missing subtree prefix directory: $prefix" >&2
  exit 1
fi

if ! git diff --quiet || ! git diff --cached --quiet; then
  echo "OS repo must be clean before running subtree sync." >&2
  echo "Commit or stash your changes first." >&2
  exit 1
fi

case "$action" in
  pull)
    exec git subtree pull --prefix="$prefix" "$remote" "$branch" --squash
    ;;
  push)
    exec git subtree push --prefix="$prefix" "$remote" "$branch"
    ;;
  split)
    exec git subtree split --prefix="$prefix" --branch "${service}-${branch}-split"
    ;;
  *)
    echo "Unknown action: $action" >&2
    usage
    exit 1
    ;;
esac
