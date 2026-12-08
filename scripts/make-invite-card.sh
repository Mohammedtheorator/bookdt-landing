#!/bin/sh
# Renders scripts/invite-card.html to public/invite-card.png (1200x630) with
# headless Chrome. Needs Google Chrome and a network connection (the fonts).
set -eu
cd "$(dirname "$0")/.."
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
"$CHROME" --headless=new --hide-scrollbars --force-device-scale-factor=1 \
  --window-size=1200,630 --virtual-time-budget=5000 \
  --screenshot="$PWD/public/invite-card.png" "file://$PWD/scripts/invite-card.html"
sips -g pixelWidth -g pixelHeight public/invite-card.png
