#!/usr/bin/env bash
set -euo pipefail
# Silent excerpts of the real local lab. No music or SFX from the tour.
tour=../../docs/media/kubedojo-promo.mp4
cut_shot() {
  ffmpeg -loglevel error -y -ss "$1" -i "$tour" -t "$2" -an -c:v libx264 -crf 12 -pix_fmt yuv420p "out/$3.mp4"
}
cut_shot 22 6 terminal
cut_shot 50 3.5 checked
ffmpeg -loglevel error -y -ss 52.8 -i "$tour" -vf crop=1024:796:52:29 -frames:v 1 out/checks.png
cp ../../docs/images/track.png out/track.png
