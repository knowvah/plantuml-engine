# T1: ship `aws` in `@knowvah/plantuml-stdlib-aws`

**Decisions:** D1, D2, D3, D4.

**Read-set:** `scripts/build-stdlib-packages/package-specs.ts` (`AWSLIB14_MODULE`, `STDLIB_AWS_PACKAGE`),
`emit-remote-manifest.ts`, `packages/stdlib-aws/`, `tests/unit/stdlib-package-files.test.ts`,
`tests/unit/stdlib-packages.test.ts:100-290`, `tests/unit/stdlib-eager-omission.test.ts:50-105`,
`tests/integration/stdlib-remote-e2e.test.ts:195-240`, `tests/helpers/lock-pressure-budget.ts`.

## Tests first

1. `stdlib-eager-omission.test.ts`: the exact index text gains `export { awsRemote } from './aws.remote.js';`, in the order
   `remoteModules` lists the modules. `aws.js` and `aws.d.ts` are not emitted; `aws.remote.js` is.
2. `stdlib-package-files.test.ts`: `./aws.remote` in `REMOTE_EXPORTS_CASES`; `awsRemote` has name `aws` and 1313 files; and
   the `aws` manifest paths are all in the pack.
   - **Pack each package once.** A pack now takes about 13 s and holds the stdlib build lock, whose wait limit is 30 s. Give
     the case one package with a list of manifests, rather than adding a second `stdlib-aws` case that packs again.
   - `ceilingMb: 140`, with D4's measured size and limit in the comment.
   - Assert that the pack contains `licenses/aws/LICENSE`.
3. `stdlib-packages.test.ts`: `storage/amazons3/bucket/bucket` maps to `Storage/AmazonS3/bucket/bucket.puml`. Add a
   verbatim check over **every** `aws` file: shipped copy sha256 equals `assets/manifests/aws.json`.
4. `stdlib-remote-e2e.test.ts`: #172's repro (the source is `AWS_V1_DIAGRAM` in `tests/e2e/playground-stdlib.spec.ts`)
   through `awsRemote` and the disk fetcher. Assert the fetched URLs exactly, and that `www.insecurity.co`,
   `logs.insecurity.co` and `events` are drawn.

## Then

1. `package-specs.ts`: an `AWS_MODULE` constant, in `remoteModules`. Comment that this is the legacy
   `milo-minderbinder/AWS-PlantUML` bundle and unrelated to the `awslib` alias.
2. `copy-assets.mjs`: add `aws` to `ASSET_FOLDERS`. Its header and the package's `.gitignore` comment name only `awslib14`;
   cover both bundles and both licences.
3. `package.json`: the `./aws.remote` export, a description that names both bundles, and `license` per D2.
4. `licenses/aws/LICENSE`: `cp` the evidence file. Do not retype it.
5. `README.md` and `LICENSES.md`: every fact in D2, a usage example for `awsRemote`, and the installed size. Fix the stale
   statements (decisions.md, "Documentation that disagrees", items 2 and 3).

**Interface output** (consumed by T2 and T3):
`@knowvah/plantuml-stdlib-aws/aws.remote` exports
`awsRemote: StdlibRemoteManifest = { name: 'aws', files: Record<lowercase key, real path> }`, with no `aliasOf`. Assets are in
`packages/stdlib-aws/assets/aws/`.

## Acceptance
- Given a fresh `build:stdlib`, when the package index is imported, then `awsRemote.name` is `aws` and it lists 1313 files.
- Given `npm pack --dry-run --json` in `packages/stdlib-aws`, then every `awsRemote` path and `licenses/aws/LICENSE` are in
  the file list, and the unpacked size is under 140 MiB.
- Given each shipped `assets/aws/**/*.puml`, then its sha256 equals the committed manifest's.
- Given #172's repro and a disk fetcher, when rendered, then only the files it includes are fetched and both bucket labels
  are drawn.
- Given the awslib14 and awslib outputs, then they are byte-identical to `/tmp/sa1-base-generated`.

**Observability:** N/A, no new observable operations. **Rollback:** Reversible (see task-contract.md for the npm release).
