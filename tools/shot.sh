#!/bin/sh
# A screenshot of one mock window, in headless Chrome.
# Usage: tools/shot.sh <out.png> <width> <height> <scale> '<JSON>'   (JSON: see tools/harness.html)
# Example — the dock as compared with the app (compare/bateri/dock-*.png):
#   tools/shot.sh /tmp/dock.png 900 600 2 '{"opts":{"settings":{"mock.w":900,"mock.h":600}},"flat":true}'
set -eu
here=$(cd "$(dirname "$0")" && pwd)
json=$(python3 -c 'import sys,urllib.parse;print(urllib.parse.quote(sys.argv[1]))' "${5:-{\}}")
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --hide-scrollbars \
  --force-device-scale-factor="$4" --window-size="$2,$3" --allow-file-access-from-files \
  --virtual-time-budget="${VT:-1500}" --screenshot="$1" "file://$here/harness.html#$json" 2>/dev/null
echo "$1"
