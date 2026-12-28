#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

ENVIRONMENT="${1:-}"
case "$ENVIRONMENT" in
  test|prod) ;;
  *) echo "Usage: $0 <test|prod>" >&2; exit 2 ;;
esac

export APP_ENV="$ENVIRONMENT"
export EXPO_PUBLIC_APP_ENV="$ENVIRONMENT"
export EXPO_PUBLIC_PLATFORM=web
export EXPO_PUBLIC_ENABLE_VCONSOLE=0
export EXPO_WEB_BASE_URL="${EXPO_WEB_BASE_URL:-/dist/web/$ENVIRONMENT}"
# 生产与云构建统一读取 prod 配置，不继承终端中可能残留的开发地址。
profile_url="$(node -p 'require("./eas.json").build[process.env.APP_ENV].env.EXPO_PUBLIC_API_BASE_URL || ""')"
if [[ "$ENVIRONMENT" == test ]]; then
  export EXPO_PUBLIC_API_BASE_URL="${EXPO_PUBLIC_API_BASE_URL:-$profile_url}"
else
  export EXPO_PUBLIC_API_BASE_URL="$profile_url"
fi

OUTPUT_DIR="$ROOT_DIR/dist/web/$ENVIRONMENT"
rm -rf "$OUTPUT_DIR"
exec pnpm exec expo export --platform web --output-dir "$OUTPUT_DIR"
