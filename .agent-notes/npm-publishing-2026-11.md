## Observation: publishConfig.registry alone does not beat .npmrc's scope mapping
- **Context**: Preparing the first npm publish of the ten lockstep packages.
- **Finding**: With `.npmrc` mapping `@knowvah` to npm.pkg.github.com, npm's `pickRegistry` (npm-registry-fetch, npm 11.19.1) returned `https://npm.pkg.github.com` for `@knowvah/plantuml-engine` even though `publishConfig.registry` was npmjs. Only `publishConfig["@knowvah:registry"]` redirects it. A CLI `--@knowvah:registry=<url>` beats publishConfig (confirmed with `npm publish --dry-run`). The removed RELEASING.md said "no extra flags are needed"; that was wrong.
- **Impact**: Any new package under packages/ needs the scope pin; `tests/unit/scripts/release-lockstep.test.ts` enforces it.
- **Confidence**: High

## Observation: npm 11 `npm view pkg@<missing-version>` exits 404
- **Context**: Making scripts/release/publish.sh skip versions already published.
- **Finding**: `npm view @knowvah/dot-engine@99.0.0 version` exits 1 with E404 "No match found for version" (npm 11.19.1); an existing version prints the version and exits 0. publish.sh compares the printed value anyway, so an auth/network failure falls through to `npm publish`, which then fails loudly.
- **Impact**: Safe to use for idempotent re-runs.
- **Confidence**: High

## Observation: sibling @knowvah packages are private on GitHub Packages
- **Context**: Deciding the visibility of the GitHub Packages copies.
- **Finding**: `gh api /orgs/knowvah/packages/npm/<name>` (2026-11-30): dot-engine, elk-engine and theme are `private`, each linked to its own repo. Needs a `gh` token with `read:packages` (`gh auth refresh -h github.com -s read:packages`).
- **Impact**: PUBLISHING.md bootstrap step 4 tells the maintainer to keep the plantuml-* packages private to match.
- **Confidence**: High
