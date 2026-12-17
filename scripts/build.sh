#!/usr/bin/env bash
set -euo pipefail

project_root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
dist_root="$project_root/dist"
cd "$project_root"


rm -rf "$dist_root"
mkdir -p "$dist_root/server" "$dist_root/.openai"
cp -r drizzle "$dist_root/drizzle"
python3 scripts/source.py
node scripts/embed.mjs
cp "$project_root/worker/index.js" "$dist_root/server/index.js"
if test -f .openai/hosting.json; then cp .openai/hosting.json "$dist_root/.openai/hosting.json"; else echo "{}" > "$dist_root/.openai/hosting.json"; fi

echo "Built $dist_root"
