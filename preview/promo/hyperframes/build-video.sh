#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../../.." && pwd)"
OUT_MP4="${1:-$REPO_ROOT/docs/media/kubedojo-academy-promo.mp4}"

mkdir -p "$SCRIPT_DIR/assets" "$SCRIPT_DIR/dist" "$(dirname "$OUT_MP4")"
cp "$REPO_ROOT/docs/images/"{assistant-workspace.png,report.png} "$SCRIPT_DIR/assets/"

for req in assets/music.wav assets/academy-live.mp4 assets/qr.svg; do
  if [ ! -f "$SCRIPT_DIR/$req" ]; then
    echo "Missing $req — record live Academy clip & stage CC-BY audio first (see docs/media/CREDITS.md)" >&2
    exit 1
  fi
done

cd "$SCRIPT_DIR"
npx --yes hyperframes@0.9.104 check
npx --yes hyperframes@0.9.104 render --output dist/video-raw.mp4 --quality standard

ffmpeg -y -v error \
  -i dist/video-raw.mp4 \
  -c:v libx264 -preset medium -crf 23 -pix_fmt yuv420p -movflags +faststart \
  -c:a aac -b:a 160k -ar 48000 -ac 2 \
  "$OUT_MP4"

echo "Built: $OUT_MP4"
ls -lh "$OUT_MP4"
