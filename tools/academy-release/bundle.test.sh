#!/usr/bin/env bash
set -euo pipefail
tool="$(cd "$(dirname "$0")" && pwd)/bundle.sh"
tmp="$(mktemp -d)"
trap 'rm -rf -- "$tmp"' EXIT
cd "$tmp"
mkdir -p preview/public/assets
echo home > preview/public/index.html
echo js > "preview/public/assets/app 1.js"
ln -s index.html preview/public/link
if bash "$tool" pack bad.tar; then exit 1; fi
unlink preview/public/link
digest="$(bash "$tool" pack site.tar)"
tree_before="$(bash "$tool" digest preview/public)"
mv preview/public before
mkdir preview/public
if bash "$tool" unpack missing.tar "$digest"; then exit 1; fi
cp site.tar changed.tar
echo other >> changed.tar
if bash "$tool" unpack changed.tar "$digest"; then exit 1; fi
test ! -e preview/public/index.html
# Tamper with expected tree digest while keeping archive hash valid to prove tree verification runs.
bad_tree="$(printf '0%.0s' {1..64}):${digest#*:}"
if bash "$tool" unpack site.tar "$bad_tree"; then exit 1; fi
test ! -e preview/public/index.html
bash "$tool" unpack site.tar "$digest"
diff -r before preview/public
tree_after="$(bash "$tool" digest preview/public)"
test "$tree_before" = "$tree_after"
