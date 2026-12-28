#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

ENVIRONMENT="${1:-}"
PLATFORM="${2:-}"
VERSION_MODE="${3:-}"

if [[ -z "$ENVIRONMENT" ]]; then
  read -r -p "Environment (test/pre/prod): " ENVIRONMENT
fi
if [[ -z "$PLATFORM" ]]; then
  read -r -p "Platform (ios/android): " PLATFORM
fi
case "$ENVIRONMENT" in test|pre|prod) ;; *) echo "Environment must be test, pre, or prod." >&2; exit 2 ;; esac
case "$PLATFORM" in ios|android) ;; *) echo "Platform must be ios or android." >&2; exit 2 ;; esac

if [[ -z "$VERSION_MODE" ]]; then
  echo "Version: 1) patch  2) minor  3) major  4) manual"
  read -r -p "Choose version update [1-4]: " VERSION_MODE
fi
MANUAL_VERSION=""
case "$VERSION_MODE" in
  1|patch) VERSION_MODE=patch ;;
  2|minor) VERSION_MODE=minor ;;
  3|major) VERSION_MODE=major ;;
  4|manual)
    VERSION_MODE=manual
    read -r -p "Enter version (x.y.z): " MANUAL_VERSION
    ;;
  *) echo "Version choice must be 1/patch, 2/minor, 3/major, or 4/manual." >&2; exit 2 ;;
esac

export APP_ENV="$ENVIRONMENT"
export EXPO_PUBLIC_APP_ENV="$ENVIRONMENT"
export EXPO_PUBLIC_PLATFORM="$PLATFORM"
export EXPO_PUBLIC_ENABLE_VCONSOLE=0
# 云构建只读取所选 EAS profile 的网关，确保本地解析配置与远程构建一致。
EXPO_PUBLIC_API_BASE_URL="$(node -p 'require("./eas.json").build[process.env.APP_ENV].env.EXPO_PUBLIC_API_BASE_URL || ""')"
export EXPO_PUBLIC_API_BASE_URL

node - "$VERSION_MODE" "$MANUAL_VERSION" <<'NODE'
const fs = require('node:fs');
const [, , mode, manualVersion] = process.argv;
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const app = JSON.parse(fs.readFileSync('app.json', 'utf8'));
const current = app.expo.version || pkg.version;
const semver = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
if (!semver.test(current)) throw new Error(`Expected semantic version x.y.z, got: ${current}`);
const [major, minor, patch] = current.split('.').map(Number);
const next = {
  patch: `${major}.${minor}.${patch + 1}`,
  minor: `${major}.${minor + 1}.0`,
  major: `${major + 1}.0.0`,
  manual: manualVersion,
}[mode];
if (!semver.test(next)) throw new Error(`Invalid version: ${next}`);
app.expo.version = next;
pkg.version = next;
fs.writeFileSync('app.json', `${JSON.stringify(app, null, 2)}\n`);
fs.writeFileSync('package.json', `${JSON.stringify(pkg, null, 2)}\n`);
console.log(`App version: ${current} -> ${next}`);
NODE

pnpm exec prettier --write app.json package.json
exec pnpm dlx eas-cli build --profile "$ENVIRONMENT" --platform "$PLATFORM"
