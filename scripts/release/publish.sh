#!/usr/bin/env bash
# Publish the root package and every packages/* workspace package, in the
# order `lockstep.ts order` prints (each after the packages it depends on or
# peers with). PUBLISHING.md describes when each target is used.
#
# Usage: scripts/release/publish.sh <npmjs|github>
#   npmjs   registry.npmjs.org, first (OIDC trusted publishing in CI,
#           provenance automatic)
#   github  npm.pkg.github.com, second
# Every version goes to both registries, npmjs first: by hand for the first
# publish, by .github/workflows/release.yml afterwards.
#
# A version already on the target registry is skipped, so a run that failed
# part-way can be repeated. Run `npm run build:stdlib` first: the stdlib
# packages ship a generated/ tree that only that root script produces.
set -euo pipefail

case "${1:-}" in
  npmjs) registry=https://registry.npmjs.org/ ;;
  github) registry=https://npm.pkg.github.com ;;
  *)
    echo "usage: $0 <npmjs|github>" >&2
    exit 2
    ;;
esac

cd "$(dirname "$0")/../.."

# .npmrc maps @knowvah to GitHub Packages and each publishConfig pins
# `@knowvah:registry` to npmjs. npm prefers a scope registry over --registry,
# and a CLI flag over publishConfig, so this flag is what selects the target.
scope_flag="--@knowvah:registry=$registry"

order="$(npx --no-install jiti scripts/release/lockstep.ts order)"
for dir in $order; do
  name="$(node -p "require('./$dir/package.json').name")"
  version="$(node -p "require('./$dir/package.json').version")"
  if [ "$(npm view "$name@$version" version "$scope_flag" 2>/dev/null)" = "$version" ]; then
    echo "==> $name@$version already on $registry, skipping"
    continue
  fi
  echo "==> publishing $name@$version ($dir) to $registry"
  if [ "$dir" = "." ]; then
    npm publish "$scope_flag"
  else
    npm publish --workspace "$dir" "$scope_flag"
  fi
done
