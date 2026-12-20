#!/usr/bin/env bash
# AC-LAB-08. Bind the only archive accepted by the image job to the verifying job
# using both the archive SHA-256 and the deterministic sorted file-tree digest.
set -euo pipefail
export LC_ALL=C

hash_sha256() {
  if command -v sha256sum >/dev/null 2>&1; then
    sha256sum "$@" | awk '{print $1}'
  else
    shasum -a 256 "$@" | awk '{print $1}'
  fi
}

tree_digest() {
  local dir="$1"
  (
    cd "$dir"
    find . -type f ! -name .gitkeep -print0 \
      | sort -z \
      | while IFS= read -r -d '' file; do
          printf '%s  %s\n' "$(hash_sha256 "$file")" "$file"
        done \
      | hash_sha256
  )
}

case "${1:-}" in
  digest)
    dir="${2:-preview/public}"
    test -s "$dir/index.html"
    test -z "$(find "$dir" ! -type d ! -type f -print -quit)"
    tree_digest "$dir"
    ;;
  pack)
    test -s preview/public/index.html
    test -z "$(find preview/public ! -type d ! -type f -print -quit)"
    tree_sha="$(tree_digest preview/public)"
    tar -cf "$2" -C preview/public .
    archive_sha="$(hash_sha256 "$2")"
    printf '%s:%s\n' "$tree_sha" "$archive_sha"
    ;;
  unpack)
    [[ "${3:-}" =~ ^[0-9a-f]{64}:[0-9a-f]{64}$ ]]
    expected_tree="${3%%:*}"
    expected_archive="${3#*:}"
    test -f "$2"
    [[ "$(hash_sha256 "$2")" == "$expected_archive" ]]
    test -z "$(find preview/public -type f ! -name .gitkeep -print -quit)"
    stage="$(mktemp -d)"
    trap 'rm -rf -- "$stage"' EXIT
    tar -xf "$2" -C "$stage"
    test -s "$stage/index.html"
    test -z "$(find "$stage" ! -type d ! -type f -print -quit)"
    [[ "$(tree_digest "$stage")" == "$expected_tree" ]]
    tar -cf - -C "$stage" . | tar -xf - -C preview/public
    test -s preview/public/index.html
    ;;
  *) exit 2 ;;
esac
