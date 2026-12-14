# Observations: stdlib-aws-v1 (sa1)

## Observation: the s4 audit matched a licence to a bundle by name
- **Context**: Packaging the legacy `aws` (v1) bundle for #226.
- **Finding**: `planning/s4-stdlib-audit.md` listed `aws` with `awslib*` under
  awslabs' CC BY-ND 2.0 licence. `assets/stdlib.manifest.json` gives `aws` the
  source `milo-minderbinder/AWS-PlantUML`, which is MIT. The issue and its
  ruling inherited the error. Corrected in the audit on 2026-12-13.
- **Impact**: Before packaging another captured bundle, read the licence of the
  `source` repository in `assets/stdlib.manifest.json`, not the audit table.
- **Confidence**: High (upstream `LICENSE` fetched; three files compared byte
  for byte with the upstream tag `18.2.22`).

## Observation: each served bundle needs its own licence file
- **Context**: `docs-site/copy-stdlib-assets.mjs` copied a package's top-level
  `LICENSE*` beside every bundle it served.
- **Finding**: The script now takes `licenses/<bundle>/*` and exits 1 when that
  folder has no `LICENSE`.
- **Impact**: A bundle added to any asset-bearing package needs
  `licenses/<assetFolder>/LICENSE` before the docs site will build.
- **Confidence**: High (ran the script with the folder moved away).

## Observation: stale statements left in two other packages
- **Context**: Reading the sibling packages' documents while fixing
  `packages/stdlib-aws`.
- **Finding**:
  - `packages/stdlib/LICENSES.md:17` and
    `packages/stdlib-tupadr3/LICENSES.md:33` cite plantuml-stdlib commit
    `bdbb819f…`. `assets/stdlib.manifest.json` pins
    `5535b9a3102848446180756e5a5763cb98fe6b83`.
  - `packages/stdlib-tupadr3/README.md:44,57` passes a `stdlibRegistry` of a
    remote bundle to `renderSync`, which cannot fetch. It needs `await render`.
    The same example in `packages/stdlib-aws/README.md` was fixed.
- **Impact**: Both are documentation only; fix them in one cleanup change.
- **Confidence**: High.

## Observation: three packages still judge a stale `assets/` copy by file count
- **Context**: Post-mission review. `copy-assets.mjs` runs as `prepack`, so it
  decides what `npm publish` ships.
- **Finding**: `isUpToDate()` in `packages/stdlib-aws/scripts/copy-assets.mjs`
  now compares contents. The copies in
  `packages/{stdlib-tupadr3,emoji,sprites-archimate}/scripts/copy-assets.mjs`
  still compare only the number of files, so a re-pin that changes a file but
  not the count leaves the old copy in place in a warm checkout.
- **Impact**: The release workflow starts from a clean checkout and is not
  affected. Before a local publish after a re-pin, delete `packages/*/assets`,
  or give those scripts the same comparison.
- **Confidence**: High (a fixture test reproduced it in `stdlib-aws`:
  `tests/unit/stdlib-copy-assets.test.ts`).
