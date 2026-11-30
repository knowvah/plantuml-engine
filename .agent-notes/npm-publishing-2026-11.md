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

## Observation: npmjs shows an accepted publish minutes later, up to ~13 min
- **Context**: Verifying the first automated release, 0.2.1 (run 46530807193, 2026-11-30).
- **Finding**: `npm publish` printed `+ <name>@0.2.1` and a provenance log entry for all ten around 22:53 UTC, but cache-busted registry reads showed four versions only later: plantuml-engine 22:57:14, stdlib-aws 22:57:36, stdlib 22:59:29, stdlib-tupadr3 23:05:55 (registry `time` field). The smaller packages appeared 2–3 minutes after publish. The delay is registry-side. What sets its length is not established: it does not track tarball size (root, 14.3 MB, took ~4 min) or file count cleanly (tupadr3, 6,858 files, took ~13 min).
- **Impact**: A package missing from npmjs for several minutes after a green release run is not a failure; do not re-run or delete the tag. Re-check after ~15 minutes before treating it as one.
- **Confidence**: High (timestamps from the registry and run log); Medium on the ~15-minute bound.
