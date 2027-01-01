#!/usr/bin/env bash
# Serves the thirteen pages with the components of one tree: serve.sh <tree> <port>
# <tree> is a checkout of this repository at any commit, with its packages installed.
# The host and the pages are today's; only the components, their theme and their packages are the tree's.
set -euo pipefail
proof=$(cd "$(dirname "$0")" && pwd)
tree=$(cd "$1" && pwd)
into="$tree/packages/ui/proof-host"
rm -rf "$into"
mkdir -p "$into"
cp "$proof"/host/* "$into"/
cp -r "$proof"/pages "$into"/pages
cd "$tree/packages/ui"
exec node_modules/.bin/vite --config proof-host/vite.config.mjs --port "$2"
