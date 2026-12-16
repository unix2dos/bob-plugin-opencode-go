#!/bin/sh
set -eu
cd "$(dirname "$0")"
node --test test/plugin.test.cjs
version=$(node -p 'require("./plugin/info.json").version')
mkdir -p dist
out="$PWD/dist/OpenCode-Go-$version.bobplugin"
tmp=$(mktemp -d "$PWD/dist/.build.XXXXXXXX")
trap 'rm -f "$tmp/package.zip"; rmdir "$tmp"' EXIT
(cd plugin && zip -q -X "$tmp/package.zip" info.json main.js icon.png NOTICE.txt)
unzip -t "$tmp/package.zip"
mv "$tmp/package.zip" "$out"
shasum -a 256 "$out"
