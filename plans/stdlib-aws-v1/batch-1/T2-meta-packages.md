# T2: `awsRemote` through the meta-packages

**Decisions:** D1, D2.

**Read-set:** `scripts/build-stdlib-packages/emit-all-index.ts`, `tests/unit/stdlib-all-exports.test.ts`,
`packages/stdlib-all/{README,LICENSES}.md`, `packages/all/{index.js,README.md,LICENSES.md}`.

**Interface input:** T1's `awsRemote`.

## Work

1. **Red:** in `stdlib-all-exports.test.ts`, `EXPECTED_JS` gains `awsRemote` on the `-stdlib-aws` line, and a new case
   asserts `awsRemote.name` is `aws`, no `aliasOf`, 1313 files. Update the counts in the file's comments.
2. `emit-all-index.ts`: add the name to the explicit list, and fix the header comment's "three remote manifests".
   `packages/all` re-exports `-stdlib-all` with `export *`, so it needs no code change.
3. `stdlib-all/README.md`, `stdlib-all/LICENSES.md`, `all/README.md`, `all/LICENSES.md`: list `awsRemote` with the other
   manifests, and give `aws` v1 its own licence line (D2). The existing "AWS icons: CC BY-ND" sections now mean `awslib14`
   only, so say so. State the installed size where each README describes what it pulls in. `stdlib-all/README.md` says
   "tupadr3 alone is the bulk of it", which is no longer true.

## Acceptance
- Given the built `stdlib-all` index, when imported, then `awsRemote` resolves with 1313 files.
- Given `emitAllIndexJs()`, then it equals the pinned text.
- Given the four documents, then none attributes CC BY-ND to `aws` v1, and each names its MIT source.

**Observability:** N/A, no new observable operations. **Rollback:** Reversible.
