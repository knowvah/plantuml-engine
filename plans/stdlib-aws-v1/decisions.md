# Decisions (sa1)

## Auto-confirmed (unattended)

The maintainer decided **that** `aws` v1 is published, and as option 1 (issue #226, 2026-11-23). Everything below was
decided by the planner on 2026-12-13 and is open to audit.

### D1: ship it inside `@knowvah/plantuml-stdlib-aws`, as `./aws.remote`

- **Decision.** Add one concrete remote module to `STDLIB_AWS_PACKAGE`: file base name `aws`, export name `aws` (so the
  emitter names the binding `awsRemote`), bundle name `aws`, asset folder `aws`. No eager module.
- **Evidence.** Option 1 names this package and this subpath. SI12 ADR-2/ADR-5 removed eager modules from this package.
- **Consequence.** The installed package grows from 8.3 MB to 122 MB, also for a consumer who only wants `awslib14`. The
  download grows to 7.2 MB, because the sprites are hex text and compress about 17:1.
- **Rejected.** (b) A separate `-stdlib-aws-v1` package: it keeps `awslib14` installs small, but it is not what was ruled,
  and it adds an eleventh lockstep package that needs a trusted publisher set up by hand before the next release works
  (`PUBLISHING.md` step 3). (c) An eager `BundleData` module: 113 MB in one chunk.

### D2: the licence is MIT, not CC BY-ND

- **Decision.** Ship `milo-minderbinder/AWS-PlantUML`'s own `LICENSE` verbatim as `packages/stdlib-aws/licenses/aws/LICENSE`
  (copy `evidence/AWS-PlantUML-LICENSE.txt`). The texts must state all of:
  1. The source is https://github.com/milo-minderbinder/AWS-PlantUML, version 18.02.22, MIT, (c) 2015 Chris Passarello.
  2. The upstream README says the sprites were generated from Amazon's "AWS Simple Icons" set, version 17.10.18.
  3. No separate licence for that icon artwork was found, so its terms are **not independently confirmed**.
  4. The files are shipped unmodified, as PlantUML's own stdlib ships them.
  5. CC BY-ND 2.0 applies to `awslib14` only.
- **Also.** `package.json` `license` becomes `SEE LICENSE IN LICENSES.md`. `LICENSE` holds only the CC BY-ND text, which
  after this change covers about 7% of the package's bytes. `LICENSES.md` already ships, and it lists both.
  `assetPackages` in `packages/all/index.js` keeps `CC-BY-ND-2.0` for this package: that list names the most restrictive
  licence in each, and that is still true.
- **Evidence** (fetched 2026-12-13).
  - `assets/stdlib.manifest.json`: `aws` has `source: https://github.com/milo-minderbinder/AWS-PlantUML`, no `license`.
    `awslib*` has `source: https://github.com/awslabs/aws-icons-for-plantuml`.
  - The GitHub licence API reports MIT. `LICENSE` is byte-identical at `master` and at tag `18.2.22` (sha256
    `ba9c9404…1bdd5`).
  - `common.puml`, `Storage/AmazonS3/AmazonS3.puml` and `Storage/AmazonS3/bucket/bucket.puml` under `assets/stdlib/aws`
    are byte-identical to `dist/` at tag `18.2.22`.
  - https://aws.amazon.com/architecture/icons/ says "We allow customers and partners to use these toolkits and assets to
    create architecture diagrams." It names no licence and no redistribution terms.
- **Why this is not a new ruling request.** The ruling is to publish, and the true licence is more permissive than the one
  the issue assumed. si5b D2 held a bundle back only "until their licenses are read", and this one now has been. An
  unconfirmed artwork licence stated openly is how `tupadr3`'s `weather` and `govicons` categories already ship
  (`packages/stdlib-tupadr3/LICENSES.md`). Nothing is published until the maintainer merges, so the README, the commit
  body and the report put this in front of them first.
- **Rejected.** (b) Follow the issue's "with the CC BY-ND licence" literally: it would misstate the licence and drop the
  copyright notice MIT requires. (c) Park the issue: the maintainer has already ruled on publishing.

### D3: verbatim `.puml` files only

- **Decision.** `copy-assets.mjs` copies the bundle as it copies `awslib14`: every `.puml`, byte for byte, and nothing else.
  The bundle's `README.md` is PlantUML's metadata stub and is not shipped, which matches `awslib14`.
- **Evidence.** `packages/stdlib-aws/scripts/copy-assets.mjs`, `ASSET_FOLDERS` and `walkPumlFiles`; si5b D3.

### D4: the size ceiling comes from jsDelivr

- **Decision.** The package's unpacked-size ceiling test moves from 10 MiB to **140 MiB** (146,800,640 B), and its comment
  cites the 150 MB limit and the measured size: 122,054,773 B in the planning trial, 122,223,074 B as shipped.
- **Why.** `docs/stdlib-remote.md` documents a pinned jsDelivr `baseUrl`. Above 150 MB that recipe would break for
  `awslib14` users too.
- **Evidence** (fetched 2026-12-13). jsDelivr: "Neither jsDelivr CDN nor this API supports packages larger than 50 MB for
  GitHub and 150 MB for npm." (https://github.com/jsdelivr/data.jsdelivr.com README). GitHub: "The tarball for an npm
  version must be smaller than 256MB in size."
  (https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-npm-registry). Pages:
  "Published GitHub Pages sites may be no larger than 1 GB."
  (https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits).

### D5: each served bundle carries its own licence at its root

- **Decision.** `copy-stdlib-assets.mjs` puts the files of `packages/<pkg>/licenses/<folder>/` at `/stdlib/<folder>/`, with
  `LICENSES.md` and the package's `licenses/` directory as today. It fails when `licenses/<folder>/` has no `LICENSE`.
- **Why.** Today it copies the package's top-level `LICENSE*`. For `aws` that would put the CC BY-ND text at
  `/stdlib/aws/LICENSE`, which is the wrong licence for those files.
- **Evidence.** `licenses/awslib14/{LICENSE,LICENSE-CODE}` and `licenses/tupadr3/LICENSE` are byte-identical to their
  packages' top-level files (`diff`, 2026-12-13), so nothing changes for the two bundles served today.
- **Rejected.** (b) Special-case `aws` in the script.

### D6: correct the records that misled this issue

- **Decision.** T4 corrects the audit table row in `planning/s4-stdlib-audit.md:125` and adds a dated note to si5b D2. The
  original text stays readable.

### D7: withdrawn, the bundle is not shipped (maintainer ruling, 2026-12-14)

- **Decision.** Replaces the ruling of 2026-11-23 and D1-D4. No package and no page of ours carries `aws` v1. AWS icons
  come from `awslib14`, which Amazon publishes itself under CC BY-ND 2.0. D5 and D6 stand.
- **Why.** The library is MIT, but its sprites are a third party's conversion of Amazon's "AWS Simple Icons", and no
  licence was found for that artwork. Amazon's licence for its current icons allows no derivatives, so assuming it would
  not plainly allow that conversion either.
- **Kept from the mission.** The demo editor fix, the content check in `copy-assets.mjs`, the licence checks in
  `copy-stdlib-assets.mjs` and `docs.yml`, and the documentation corrections.
- **Released once.** 0.5.0 (2026-12-14) carried it: the pull request was merged before this ruling reached the branch. No
  other version does.

## Operational readiness

- **Observability.** N/A: static assets and an npm package. The signals a user sees are the library's include error page
  and `StdlibResourceFetchError`.
- **Rollback.** The repository change is **Reversible**: revert the squash commit. **The npm release is not**: a published
  version can be removed only within 72 hours, then only deprecated. It happens on the maintainer's merge, not in this
  mission, and the maintainer acknowledged publishing in the #226 ruling.
- **Scale.** A diagram fetches the manifest chunk once plus one file per include. #172's repro fetches three files. The
  whole bundle is never loaded. The site stays near 160 MB of the 1 GB limit.
- **On-call.**
  - `/stdlib/aws/…` returns 404: the docs build skipped `docs:stdlib`. Re-run the Docs workflow.
  - jsDelivr returns 403 for the package: it passed 150 MB. The D4 test should have caught it.
  - The release times out: `release.yml` allows 60 minutes, and the pack adds about 13 s per registry.
- **Backwards compatibility.** Additive only.

## Documentation that disagrees with the code or the facts

1. `planning/s4-stdlib-audit.md:125` and issue #226 give `aws` the `awslabs` licence (D2). Fixed in T4.
2. `packages/stdlib-aws/README.md` says the sprites are "under `generated/`" and mentions a `BundleData` wrapper. Since SI12
   they are under `assets/`, and the wrapper is a remote manifest. Fixed in T1.
3. `packages/{stdlib,stdlib-aws,stdlib-tupadr3}/LICENSES.md` cite plantuml-stdlib commit `bdbb819f…`.
   `assets/stdlib.manifest.json` pins `5535b9a3102848446180756e5a5763cb98fe6b83`. T1 fixes the `-aws` one; T5 notes the
   other two.
4. `docs/stdlib-remote.md` says twice that these packages are not on npm yet. `stdlib-aws` is at 0.4.0. Fixed in T4.
