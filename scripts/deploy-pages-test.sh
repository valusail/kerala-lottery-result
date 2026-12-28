#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

: "${KERALA_PAGES_PROJECT:?Set KERALA_PAGES_PROJECT to the Kerala test Pages project}"
: "${KERALA_PAGES_BRANCH:?Set KERALA_PAGES_BRANCH to the Kerala test branch}"

EXPO_WEB_BASE_URL=/ pnpm run build:test:web
exec pnpm dlx --allow-build=esbuild --allow-build=workerd wrangler@4.172.1 pages deploy dist/web/test \
  --project-name "$KERALA_PAGES_PROJECT" --branch "$KERALA_PAGES_BRANCH"
