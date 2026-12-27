#!/bin/sh
# Makes the app icons from public/icon.svg and the share picture from the running start page.
# Needs rsvg-convert, bcli and "deno task dev --port 5213".
set -eu
cd "$(dirname "$0")/.."

for size in 180 192 512; do
  rsvg-convert -w "$size" -h "$size" public/icon.svg -o "public/icon-$size.png"
done

shots="$(mktemp -d)"
bcli shot "${1:-http://localhost:5213/}" --widths 1200 --height 630 --theme light --wait 2500 \
  --out "$shots" \
  --eval "document.querySelectorAll('.home-learn, .home-play, .home header').forEach((e) => { e.style.visibility = 'hidden' })"
mv "$shots"/*.png public/share.png
