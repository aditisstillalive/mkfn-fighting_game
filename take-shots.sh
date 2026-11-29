#!/usr/bin/env bash
# Regenerates screenshots/ from the game itself: serves game/ with make.fun's judge check (which
# fails on any console error or external request), saves one PNG per scene in shots.json, and
# converts each to a JPEG under the 256 KiB cap. Needs node, ffmpeg and ~/.makefun/judge-check.mjs.
set -euo pipefail
cd "$(dirname "$0")"
tmp="$(mktemp -d)"
mapfile -t names < <(node -e 'for (const s of require("./shots.json")) console.log(s.name)')
mapfile -t queries < <(node -e 'for (const s of require("./shots.json")) console.log("/" + s.query)')
node ~/.makefun/judge-check.mjs game "${queries[@]}" --shots "$tmp"
mkdir -p screenshots
rm -f screenshots/*.jpg
for i in "${!names[@]}"; do
  png="$tmp/$(printf '%02d' $((i + 1))).png"
  out="screenshots/${names[$i]}"
  for q in 2 3 4 5 6 8; do
    ffmpeg -loglevel error -y -i "$png" -q:v "$q" "$out"
    [ "$(stat -c %s "$out")" -le 262144 ] && break
  done
  echo "$out $(stat -c %s "$out") bytes"
done
rm -rf "$tmp"
