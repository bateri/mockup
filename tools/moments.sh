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
sel=$(grep -v '^#' "$here/tools/moments.txt" | grep -v '^[[:space:]]*$' | awk -F'\t' -v p="$pat" '$1 ~ p { print $1 " " $2 }')
base="file://$here"
# A pen's page loads modules, so it is served: an address that begins @SERVE@ is read off the server's first line.
if printf '%s\n' "$sel" | grep -q '@SERVE@'; then
  tmp=$(mktemp -d)
  mkfifo "$tmp/url"
  PORT=0 node "$here/tools/serve.mjs" > "$tmp/url" &
  srv=$!
  trap 'kill $srv 2>/dev/null; wait $srv 2>/dev/null; rm -rf "$tmp"' EXIT
  read -r base < "$tmp/url"
fi
export here out CHROME base VT="${VT:-2500}"
printf '%s\n' "$sel" |
  xargs -P "${JOBS:-6}" -L1 sh -c '
    prof=$(mktemp -d)
    case "$1" in @SERVE@*) u="$base${1#@SERVE@}" ;; *) u="$base/$1" ;; esac
    "$CHROME" --headless=new --disable-gpu --hide-scrollbars --allow-file-access-from-files --no-first-run \
      --user-data-dir="$prof" --force-device-scale-factor=1 --window-size=1280,860 \
      --virtual-time-budget="$VT" --screenshot="$out/$0.png" "$u" >/dev/null 2>&1 || true
    [ -s "$out/$0.png" ] || echo "failed: $0" >&2
    rm -rf "$prof"
  '
echo "shot into $out"
