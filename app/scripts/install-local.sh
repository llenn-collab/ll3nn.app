#!/bin/bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
APP="$ROOT/ll3nn.app"
VERSION="$(cd "$ROOT/app" && node -p 'require("./package.json").version')"
GENERATED="$ROOT/app/out/ll3nn-darwin-arm64/ll3nn v$VERSION.app"
if pgrep -f '/Contents/MacOS/ll3nn( |$)' >/dev/null; then
  echo 'Quit ll3nn before replacing its application bundle.' >&2
  exit 1
fi
cd "$ROOT/app"
npm run typecheck
npm test
npm run package
codesign --force --deep --sign - "$GENERATED"
codesign --verify --deep --strict "$GENERATED"
node scripts/with-test-library.cjs -- node scripts/smoke-canvas.cjs
if pgrep -f '/Contents/MacOS/ll3nn( |$)' >/dev/null; then
  echo 'Quit ll3nn before replacing its application bundle.' >&2
  exit 1
fi
STAGE="$(mktemp -d "$ROOT/.install-XXXXXX")"
cleanup() {
  # On failure after moving the old bundle, restore it before removing the staging directory.
  if [ ! -e "$APP" ] && [ -d "$STAGE/previous.app" ]; then
    mv "$STAGE/previous.app" "$APP"
  fi
  rm -rf "$STAGE"
}
trap cleanup EXIT
ditto "$GENERATED" "$STAGE/ll3nn v$VERSION.app"
codesign --verify --deep --strict "$STAGE/ll3nn v$VERSION.app"
if [ -e "$APP" ]; then mv "$APP" "$STAGE/previous.app"; fi
mv "$STAGE/ll3nn v$VERSION.app" "$APP"
if ! codesign --verify --deep --strict "$APP"; then
  mv "$APP" "$STAGE/failed.app"
  exit 1
fi
rm -rf "$GENERATED"
LSREGISTER='/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister'
"$LSREGISTER" -u "$GENERATED" >/dev/null 2>&1 || true
"$LSREGISTER" -f "$APP" >/dev/null 2>&1 || true
echo "Installed $APP"
