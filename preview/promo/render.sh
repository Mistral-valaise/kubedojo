#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
OUT="${PROMO_OUT:-$ROOT/preview/promo/out}"
DEST="${1:-$OUT/kubedojo-promo.mp4}"
POSTER="${2:-$OUT/kubedojo-poster.jpg}"
CAPTIONS="$OUT/captions.srt"

if [ ! -f "$OUT/capture.webm" ]; then
  echo "Run python3 preview/promo/capture.py first." >&2
  exit 1
fi

cat > "$CAPTIONS" <<'EOF'
1
00:00:00,500 --> 00:00:05,000
Kube Dojo Academy — 30 Pareto lessons across KCNA, KCSA, CKA, CKAD, CKS, and Linux/Vim

2
00:00:05,100 --> 00:00:11,000
Step through animated Kubernetes architecture diagrams with keyboard or reduced-motion support

3
00:00:11,100 --> 00:00:16,500
Explained quiz answers and local browser progress — zero sign-in, zero cookies, zero tracking

4
00:00:16,600 --> 00:00:22,000
Static-only deployment; real hands-on cluster labs run locally via the open-source Kube Dojo CLI
EOF

ffmpeg -y -i "$OUT/capture.webm" \
  -vf "scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2:color=#0b1020" \
  -c:v libx264 -preset medium -crf 24 -pix_fmt yuv420p -movflags +faststart \
  -an "$DEST"

ffmpeg -y -i "$OUT/poster-academy.png" -q:v 3 "$POSTER"
echo "Rendered $DEST and $POSTER (captions: $CAPTIONS)"
