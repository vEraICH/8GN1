#!/usr/bin/env bash
# Step 3 of the proof: today's verifier asks a page of the proof on a tree of any commit.
#   run.sh <tree> <out> <fault id> ...
# <tree> is a checkout of the commit, with its packages installed; it is changed, so use one of its own.
# Nothing of what is asked changes. What changes is how the page is reached:
#  - today's research/verifier takes the place of the tree's own (no line of it changed, but the one below);
#  - each page is put into the tree as a sample, proof-<id>, so that the walk takes it as one of ours;
#  - such a sample gets no room around it (drawn/pages.tsx gives every sample 16 pixels), as the page was drawn in step 2.
set -euo pipefail
proof=$(cd "$(dirname "$0")" && pwd)
verifier=$(dirname "$proof")
tree=$(cd "$1" && pwd)
out=$(mkdir -p "$2" && cd "$2" && pwd)
shift 2
rm -rf "$tree/research/verifier" "$tree"/packages/ui/src/components/proof-* "$tree/packages/ui/proof-host"
mkdir -p "$tree/research/verifier/target/release"
(cd "$verifier" && tar -cf - --exclude=./target --exclude=./proof .) | tar -xf - -C "$tree/research/verifier"
cp "$verifier/target/release/verifier" "$tree/research/verifier/target/release/verifier"
sed -i 's|asked.has("bare") ? <Drawn /> : |asked.has("bare") ? <Drawn /> : asked.get("of")!.startsWith("ui/src/components/proof-") ? <div data-sample-ready><Drawn /></div> : |' "$tree/research/verifier/drawn/pages.tsx"
grep -q 'components/proof-' "$tree/research/verifier/drawn/pages.tsx"
for id in "$@"; do
  into="$tree/packages/ui/src/components/proof-$id"
  mkdir -p "$into"
  cp "$proof/pages/$id.tsx" "$into/page.tsx"
  printf 'import Page from "./page";\n\nexport const page = () => <Page />;\n' > "$into/proof-$id.samples.tsx"
done
cd "$tree"
for id in "$@"; do
  # The verifier's exit code says that something was found, or that a marked trigger was not opened: both are in the text.
  node research/verifier/drawn/draw.mjs --only "proof-$id" --out "$out/$id.frames.json" > "$out/$id.txt" 2>&1 || echo "exit $?" >> "$out/$id.txt"
  if [ -f "$out/$id.frames.json" ]; then
    research/verifier/target/release/verifier --drawn "$out/$id.frames.json" --json > "$out/$id.json" 2>"$out/$id.err" || true
  fi
done
