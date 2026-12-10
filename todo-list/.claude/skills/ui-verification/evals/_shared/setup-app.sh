#!/bin/bash
# Copies the todo-list app into the eval workspace (the current directory)
# and installs one task fixture as specs/<dir>/task.md.
#
# Usage: setup-app.sh <fixture.md> <specs-subdir> [--no-deps] [--break-persistence]
#   --no-deps            skip node_modules (for cases that never start the app)
#   --break-persistence  stop the app from saving todos to localStorage,
#                        so "order kept after reload" must FAIL
set -euo pipefail

FIXTURE="$1"; SPEC_DIR="$2"; shift 2
DEPS=1; BREAK=0
for a in "$@"; do
  case "$a" in
    --no-deps) DEPS=0 ;;
    --break-persistence) BREAK=1 ;;
    *) echo "unknown flag: $a" >&2; exit 2 ;;
  esac
done

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# evals/_shared -> evals -> ui-verification -> skills -> .claude -> todo-list
APP_ROOT="$(cd "$HERE/../../../../.." && pwd)"
DEST="$PWD"

# Safety: never write into the real project.
case "$DEST/" in
  "$APP_ROOT"/*) echo "refusing to scaffold inside the project ($DEST)" >&2; exit 3 ;;
esac
[ -f "$APP_ROOT/package.json" ] || { echo "app not found at $APP_ROOT" >&2; exit 4; }

for f in app public package.json yarn.lock next.config.ts tsconfig.json \
         next-env.d.ts eslint.config.mjs postcss.config.mjs; do
  [ -e "$APP_ROOT/$f" ] && cp -R "$APP_ROOT/$f" "$DEST/"
done

if [ "$DEPS" = 1 ]; then
  # APFS clone (-c): near-instant and no extra disk; plain copy elsewhere.
  cp -Rc "$APP_ROOT/node_modules" "$DEST/" 2>/dev/null || cp -R "$APP_ROOT/node_modules" "$DEST/"
fi

mkdir -p "$DEST/specs/$SPEC_DIR"
cp "$HERE/fixtures/$FIXTURE" "$DEST/specs/$SPEC_DIR/task.md"

if [ "$BREAK" = 1 ]; then
  TARGET="$DEST/app/components/TodoApp.tsx"
  grep -q 'localStorage.setItem(KEY' "$TARGET" || { echo "persistence line not found; update setup-app.sh" >&2; exit 5; }
  sed -i '' 's|localStorage.setItem(KEY, JSON.stringify(next));|/* persistence disabled by eval scaffold */|' "$TARGET"
fi

exit 0
