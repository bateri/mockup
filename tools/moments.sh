#!/bin/sh
# Shoots the moments of tools/moments.txt, one PNG each, at a fixed size, in headless Chrome.
# Usage: tools/moments.sh <out dir> [pattern]     pattern: an extended regex over the moment names (default: all)
# Env:   JOBS (parallel Chrome runs, 6), VT (virtual-time budget in ms, 2500), CHROME (the browser).
# Two runs on the same files give the same bytes for every moment that does not draw by the clock.
set -eu
here=$(cd "$(dirname "$0")/.." && pwd)
out=${1:?usage: tools/moments.sh <out dir> [pattern]}
pat=${2:-.}
if [ -z "${CHROME:-}" ]; then
  for c in "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" google-chrome chromium chromium-browser; do
    if command -v "$c" >/dev/null 2>&1; then CHROME=$c; break; fi
  done
fi
: "${CHROME:?no Chrome found: set CHROME}"
mkdir -p "$out"
export here out CHROME VT="${VT:-2500}"
grep -v '^#' "$here/tools/moments.txt" | grep -v '^[[:space:]]*$' | awk -F'\t' -v p="$pat" '$1 ~ p { print $1 " " $2 }' |
  xargs -P "${JOBS:-6}" -L1 sh -c '
    prof=$(mktemp -d)
    "$CHROME" --headless=new --disable-gpu --hide-scrollbars --allow-file-access-from-files --no-first-run \
      --user-data-dir="$prof" --force-device-scale-factor=1 --window-size=1280,860 \
      --virtual-time-budget="$VT" --screenshot="$out/$0.png" "file://$here/$1" >/dev/null 2>&1 || true
    [ -s "$out/$0.png" ] || echo "failed: $0" >&2
    rm -rf "$prof"
  '
echo "shot into $out"
