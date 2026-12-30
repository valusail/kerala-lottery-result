#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

export APP_ENV=test
export EXPO_PUBLIC_APP_ENV=test
export EXPO_PUBLIC_PLATFORM=android
export EXPO_PUBLIC_ENABLE_VCONSOLE=1
EXPO_PUBLIC_API_BASE_URL="${EXPO_PUBLIC_API_BASE_URL:-$(node -p 'require("./eas.json").build.test.env.EXPO_PUBLIC_API_BASE_URL || ""')}"
if [[ -z "$EXPO_PUBLIC_API_BASE_URL" ]]; then
  echo "Missing EXPO_PUBLIC_API_BASE_URL for the test build." >&2
  exit 1
fi
export EXPO_PUBLIC_API_BASE_URL
# 测试 APK 使用测试网关，保持与 eas test profile 和当前接口接入状态一致。
export EXPO_PUBLIC_USE_MOCK=0

pnpm exec expo prebuild --platform android --no-clean --no-install
# 原生自动链接和 JS 打包任务的缓存不识别 vConsole 与网关环境的切换。
rm -rf android/build/generated/autolinking android/app/build/generated/autolinking
rm -rf android/app/build/generated/assets/react/release android/app/build/generated/res/react/release \
  android/app/build/intermediates/sourcemaps/react/release
(
  cd android
  ./gradlew --no-daemon :app:assembleRelease -PreactNativeArchitectures=armeabi-v7a,arm64-v8a
)

mkdir -p dist
apk="$ROOT_DIR/dist/keralaLotteryTest.apk"
temporary_apk="$(mktemp "$ROOT_DIR/dist/.keralaLotteryTest.XXXXXX")"
trap 'rm -f "$temporary_apk"' EXIT
cp android/app/build/outputs/apk/release/app-release.apk "$temporary_apk"
chmod 644 "$temporary_apk"
mv -f "$temporary_apk" "$apk"
printf '\nAPK: %s\n' "$apk"
