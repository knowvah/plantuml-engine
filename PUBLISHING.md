# Publishing

This repository publishes ten packages **in lockstep**, all at one version: the root `@knowvah/plantuml-engine` and the
nine `packages/*` workspace packages. Every version goes to **both registries**, npmjs first and GitHub Packages second.

| Registry                              | Why                                                                                                                                     | Auth                                                     |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| `registry.npmjs.org` (primary)        | Where ordinary consumers install from; provenance is attached                                                                           | OIDC trusted publishing in CI; `npm login` for bootstrap |
| `npm.pkg.github.com` (every release)  | A consumer that needs the private `@knowvah/theme` points the whole `@knowvah` scope here, so these packages must be here too           | `GITHUB_TOKEN` in CI; a `write:packages` token locally   |

Once the bootstrap below is done, releases are automated with **semantic-release**, as in
[`@knowvah/dot-engine`](https://github.com/knowvah/dot-engine) and [`@knowvah/elk-engine`](https://github.com/knowvah/elk-engine):
no long-lived npm token, and nobody runs `npm publish` by hand again.

> **A published version cannot be changed**, and after 72 hours it cannot be removed, only deprecated. A version number
> can never be reused.

## What is in place

| Piece                           | What it does                                                                                                                                                                            |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.releaserc.json`               | Branch `main`, tags `v<version>`. commit-analyzer, release-notes-generator, `@semantic-release/exec` (set the version, build, publish to npmjs), github                                 |
| `.github/workflows/release.yml` | Runs semantic-release, then publishes the same versions to GitHub Packages. Environment `release`. Runs on every push to `main`                                            |
| `scripts/release/lockstep.ts`   | `set-version <v>`: every `package.json` `version`, every internal `dependencies`/`peerDependencies` range (`^<v>`), and `src/core/version.ts` `VERSION`. `order`: the publish order     |
| `scripts/release/publish.sh`    | `npmjs` or `github`: publishes all ten in order, skipping any version already on that registry, so a failed run can be repeated                                                       |
| `scripts/release/no-npm-plugin` | Replaces `@semantic-release/npm` (`devDependencies` and `overrides` in `package.json`). semantic-release depends on that plugin, `.releaserc.json` does not use it, and it brings a second `npm` whose bundled packages carry advisories no override can fix |
| `publishConfig` (all ten)       | `access: public`; `registry` and `@knowvah:registry` both `https://registry.npmjs.org/` (below)                                                                                       |
| `npm run publish:check`         | Typecheck, `build:stdlib` (which builds the root too), `npm pack --dry-run` for all ten: shows exactly what would ship                                                                 |
| `tests/unit/scripts/release-lockstep.test.ts` | Fails if any committed manifest is off the lockstep version, has an internal range other than `^<version>`, or lacks the registry pins                                   |

**Why the two registry pins matter.** `.npmrc` maps the `@knowvah` scope to GitHub Packages, because
`@knowvah/theme` installs from there. npm prefers a scope registry over `registry`, so without
`publishConfig["@knowvah:registry"]` a plain `npm publish` goes to GitHub Packages, not npmjs. Checked with npm's own
resolver (`npm-registry-fetch` `pickRegistry`): without the pin it returns `https://npm.pkg.github.com`, with it
`https://registry.npmjs.org/`. `publish.sh` passes `--@knowvah:registry=<target>` explicitly, because a CLI flag beats
`publishConfig`. That flag is what selects GitHub Packages for the second publish.

**Why lockstep.** Every workspace package peer-depends on the root package, and `stdlib-all` and `all` depend on the
others. Under npm's caret rules a `0.x` range covers one minor only (`^0.2.0` is `>=0.2.0 <0.3.0`), so the ranges
have to move with every release. One version for all ten keeps that mechanical.

**Why `main` stays at the bootstrap version.** semantic-release writes the new version into the working copy and
publishes it, but never commits it back (main requires signed commits). The committed manifests and `VERSION` stay at
`0.2.0`; the released version lives in the git tag, on the registries and in the GitHub Release.

**Why a breaking change releases a minor.** `.releaserc.json` maps `BREAKING CHANGE` / `type!:` to a minor release.
semantic-release would otherwise jump straight to `1.0.0` on the first one, and v1.0 is a maintainer decision
(CLAUDE.md: all known diagram types conformant). When v1.0 is due, remove that `releaseRules` entry in the same
pull request as the `feat!:` commit that should cut it.

## Bootstrap (once, maintainer only)

Trusted publishing is configured on a package's npmjs settings page, which exists only once the package does, so the
first publish is manual. The `@knowvah` npm organization already exists (dot-engine and elk-engine publish under it).

### 1. First publish, by hand, to both registries

The committed version is already `0.2.0`, so nothing needs bumping or reverting. From the merged tree:

```sh
git checkout main && git pull
npm ci
npm run publish:check                      # assets/stdlib must be vendored (scripts/vendor-stdlib.ts)
npm login --registry https://registry.npmjs.org/   # once per machine; do not pass --scope (it rewrites .npmrc's mapping)
bash scripts/release/publish.sh npmjs      # 10 publishes; each asks for 2FA unless you tick "skip for 5 minutes"
bash scripts/release/publish.sh github     # needs a token with write:packages for npm.pkg.github.com in ~/.npmrc
```

`publish.sh` skips anything already published, so if it stops part-way, fix the cause and run it again.

### 2. Tag the published commit

```sh
git tag v0.2.0 <the commit that was published>
git push origin v0.2.0
```

semantic-release reads this tag as the last release and computes the next version from the commits after it.

### 3. Configure ten trusted publishers

For **each** of the ten packages, npmjs.com → **the package → Settings → Trusted Publishers → Add → GitHub Actions**:

| Field                | Value             |
| -------------------- | ----------------- |
| Organization or user | `knowvah`         |
| Repository           | `plantuml-engine` |
| Workflow filename    | `release.yml`     |
| Environment          | `release`         |

The packages: `plantuml-engine`, `plantuml-emoji`, `plantuml-sprites-archimate`, `plantuml-stdlib`,
`plantuml-stdlib-aws`, `plantuml-stdlib-tupadr3`, `plantuml-themes-gpl`, `plantuml-themes-unlicensed`,
`plantuml-stdlib-all`, `plantuml-all` (all under `@knowvah/`). A package without one fails the publish at that package.

### 4. Check the GitHub Packages side

github.com/orgs/knowvah/packages → each `plantuml-*` package. Confirm that it is linked to `knowvah/plantuml-engine`
and that the repository has **write** access to it (package settings → Manage Actions access); without that,
`GITHUB_TOKEN` cannot publish later versions. `dot-engine`, `elk-engine` and `theme` are **private** there, each
linked to its own repository (checked 2026-11-30); leave these private too unless you decide otherwise.

### 5. Switch the release trigger

**Done** (merge this change only after steps 1-4). `.github/workflows/release.yml` now has

```yaml
on:
  push:
    branches: [main]
  workflow_dispatch: # a manual retry of a failed run
```

Every merge to `main` runs semantic-release; `workflow_dispatch` stays for a manual retry.

### 6. Optional: require an approval per release

The `release` environment is created on the first workflow run. To require an approval before each publish: GitHub →
repository **Settings → Environments → `release` → Required reviewers**.

## Day to day, after the bootstrap

semantic-release analyzes **every commit that reaches `main`** since the last tag. Pull requests land as merge commits,
so that is **each commit the PR brings in**. The merge commit's own subject (`Merge pull request #…`) is not a
Conventional Commit and releases nothing. The highest bump among them wins:

| Commit                                               | Release (while 0.x) |
| ---------------------------------------------------- | ------------------- |
| `fix: …`, `perf: …`                                  | patch               |
| `feat: …`                                            | minor               |
| `feat!: …` or a `BREAKING CHANGE:` footer            | minor (see above)   |
| `docs:`, `chore:`, `ci:`, `test:`, `refactor:`, etc. | none                |

When a release is cut, the workflow sets all ten packages to the new version, runs `build:stdlib`, publishes to npmjs
with provenance, pushes the `v<version>` tag, creates the GitHub Release with generated notes, and then publishes the
same ten versions to GitHub Packages. Release notes live in the GitHub Release; `CHANGELOG.md` stops at 0.2.0.

## When a release run fails

semantic-release pushes the tag **before** its publish step. Which recovery applies depends on where the run stopped:

| Where it stopped                                       | Recovery                                                                                                                                                                                                      |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Before the tag (analysis, `build:stdlib`)              | Fix the cause and re-run the workflow (Actions → Release → Run workflow).                                                                                                                                     |
| npmjs publish, after the tag was pushed                | Delete the tag (`git push --delete origin v<version>`), fix the cause, re-run. `publish.sh` skips the packages that did land. If the GitHub Release was created, delete it too.                             |
| GitHub Packages step                                   | npmjs is complete. Re-run the workflow while `main`'s HEAD is still the tagged commit: the step rebuilds the tagged version and publishes what is missing. If `main` has moved, run step 1's `publish.sh github` by hand from the tag, after `set-version` and `build:stdlib`. |

A missing trusted publisher shows up as a 404 or `E403` from `npm publish` for that one package (step 3).

**A package missing from npmjs after a green run is usually not a failure.** The registry shows an accepted publish
after a delay: in 0.2.1, `npm publish` succeeded for all ten around 22:53 UTC, but `stdlib-tupadr3` only appeared at
23:05:55 and the root at 22:57:14. Check again after about 15 minutes before deleting a tag or re-running anything.

## What gets published

| Package                               | Contents                                                                                     |
| ------------------------------------- | -------------------------------------------------------------------------------------------- |
| `@knowvah/plantuml-engine`            | `dist/` (ESM + CJS bundles, `.d.ts`, `licenses/`) and `NOTICE`; entry points `.` and `./image-providers` |
| `@knowvah/plantuml-stdlib*`           | `generated/` (from `npm run build:stdlib`, gitignored) and, for `-aws`/`-tupadr3`, `assets/` (their `prepack`) |
| `@knowvah/plantuml-emoji`, `-sprites-archimate` | `assets/`, copied by their own `prepack`                                         |
| `@knowvah/plantuml-themes-gpl`, `-unlicensed`, `-all`, `-stdlib-all` | Re-exports and licence files                                  |

npm always adds `package.json`, `README.md` and the licence file. `npm run publish:check` lists every file.

## Removing a published version

- Within **72 hours**: `npm unpublish @knowvah/<package>@<version>`, per affected package. GitHub Packages: delete the
  version under the package's settings.
- After that, `npm deprecate @knowvah/<package>@<version> "<reason; point at the fixed version>"`. The version stays
  installable and warns on install.

## Notes

- Trusted publishing requires npm 11.5.1 or newer. The workflow uses the `volta.node` pin (Node 26), which bundles a
  newer npm, and fails early if a runner ever ships an older one.
  `publish.sh` runs that same npm: with the stub above, `npx semantic-release` has no `npm` of its own to put first on
  the `PATH`.
- Provenance is automatic with trusted publishing; no `--provenance` flag.
- `npm run release` runs semantic-release locally. Do not use it: releases are cut by the workflow, which holds the
  OIDC identity.
