# T4 — published packages carry the JSON channel

## Context

`npm run build:stdlib` (`scripts/build-stdlib-packages.ts`) writes `packages/*/generated/` from `assets/stdlib/`:
eager modules (`emit-module.ts`, `files` from `read-bundle.ts#readBundleFiles`) and, for `stdlib-aws` /
`stdlib-tupadr3`, remote manifests only (`emit-remote-manifest.ts`; `package-specs.ts:57-81`). `awslib14` is the
one packaged bundle with JSON (`all.json`, 630 bytes); a registry consumer of `@knowvah/plantuml-stdlib-aws` gets
`{}` from `<awslib/all>`'s `%load_json` today. Decision D5.

## Task (TDD: extend `tests/unit/stdlib-packages.test.ts` first)

1. `emit-module.ts`: when `readBundleJson` (T2) is defined, emit `json: { key: text }` after `files`, every key and
   value through `JSON.stringify` (the file's VERBATIM rule). `.d.ts` stays `BundleData`-typed.
2. `emit-remote-manifest.ts`: the same `json` field, inline text (no path, no fetch).
3. `types.ts` only if the generator's types need the field.
4. `tests/unit/stdlib-packages.test.ts`: the round-trip sha256 proof covers `json` values against
   `assets/manifests/awslib14.json`'s `all.json` hash; a bundle without JSON emits no `json` key.
5. `npm run build:stdlib`, then confirm `packages/stdlib-aws/generated/awslib14.remote.js` holds `all.json` and the
   other generated modules are byte-identical to before (their bundles have no JSON).

## Write-set
`scripts/build-stdlib-packages/emit-module.ts`, `scripts/build-stdlib-packages/emit-remote-manifest.ts`,
`scripts/build-stdlib-packages/types.ts` (if needed), `tests/unit/stdlib-packages.test.ts`.

## Read-set
`decisions.md` D5 · `scripts/build-stdlib-packages/emit-module.ts` · `emit-remote-manifest.ts` · `package-specs.ts` ·
`tests/unit/stdlib-packages.test.ts` (find the sha round-trip with grep) · T3's `StdlibRemoteManifest`.

## Acceptance

- Given `npm run build:stdlib`, then `awslib14.remote.js` exports a manifest whose `json['all.json']` equals
  `assets/stdlib/awslib14/all.json` byte for byte (sha256 = the committed manifest hash).
- Given the C4/archimate/cloudinsight/cloudogu/bootstrap/tupadr3 modules, then they are unchanged (no `json` key).
- Given `remoteStdlib({ manifest: awslib14Remote, baseUrl })` in a test, when `render()` reads
  `'<awslib/all.json>'` through a registry with the alias, then `%size` is 29, with no fetch.

Quality bar: 90/90/90 on the emitters. Observability: N/A — no new observable operations. Rollback: Reversible
(generated output is gitignored; revert the commit and rebuild).
Commit: `feat(stdlib): ship each bundle's json channel in the generated packages`, footer `Refs: #249`.
