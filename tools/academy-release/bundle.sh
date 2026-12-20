#!/usr/bin/env bash
# AC-LAB-08. Bind the only archive accepted by the image job to the verifying job.
set -euo pipefail
export LC_ALL=C
case "$1" in
  pack)
    test -s preview/public/index.html
    test -z "$(find preview/public ! -type d ! -type f -print -quit)"
    tar -cf "$2" -C preview/public .
    sha256sum "$2" | cut -d' ' -f1
    ;;
  unpack)
    [[ "$3" =~ ^[0-9a-f]{64}$ ]]
    [[ "$(sha256sum "$2" | cut -d' ' -f1)" == "$3" ]]
    test -z "$(find preview/public -type f ! -name .gitkeep -print -quit)"
    tar -xf "$2" -C preview/public
    test -s preview/public/index.html
    ;;
  *) exit 2 ;;
esac
