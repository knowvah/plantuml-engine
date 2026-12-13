# T3: serve and register `aws` in the playground

**Decisions:** D5.

**Read-set:** `docs-site/copy-stdlib-assets.mjs`, `docs-site/.vitepress/theme/playground-render.ts`,
`docs-site/.vitepress/theme/stdlib-packages.d.ts`, `docs-site/playground.md`,
`tests/unit/docs-site/playground-render.test.ts` (the `playgroundRegistry` block), `tests/e2e/playground-stdlib.spec.ts`.

**Interface input:** T1's `./aws.remote` subpath and `packages/stdlib-aws/assets/aws/`.

## Work

1. **Red:**
   - `playground-render.test.ts`: `aws` registers with name `aws`; `storage/amazons3/bucket/bucket` is fetched from
     `/docs/stdlib/aws/Storage/AmazonS3/bucket/bucket.puml`. The case "registers no bundle outside the packaged set" uses
     `aws` today: change it to `azure`.
   - `playground-stdlib.spec.ts`: the #172 repro becomes `test(…)`. Delete the "needs a maintainer ruling" comment above
     it. The comment above `AWS_V1_DIAGRAM` about no package shipping it is wrong now, and it also runs into the separate
     archimate comment: keep the archimate part (#228). Confirm that both labels are in the oracle SVG
     (`scripts/oracle-render.sh <out-dir> <puml>`), and that the spec fails before step 2.
2. `playground-render.ts`: an `aws` thunk with a static specifier and a base URL of `/stdlib/aws/`.
   `stdlib-packages.d.ts`: the matching declaration.
3. `copy-stdlib-assets.mjs`: `aws: 'stdlib-aws'` in `BUNDLES`, and D5's per-bundle licence. Run the package's
   `copy-assets.mjs` as today; its up-to-date check makes the second call for the same package cheap.
4. `playground.md`: a table row for `aws`, an attribution entry with every fact in D2, and no "not available here yet" for
   it. Keep a sentence saying other bundles are unavailable, with `azure` as the example. Scope the existing AWS entry to
   `awslib14`.
5. `.gitignore:84-86` comment: still accurate for `stdlib-aws`; leave it.

## Acceptance
- Given the playground, when #172's repro is entered, then `www.insecurity.co` and `logs.insecurity.co` are each drawn once
  as whole labels.
- Given `npm run docs:stdlib`, then `docs-site/public/stdlib/aws/LICENSE` equals `packages/stdlib-aws/licenses/aws/LICENSE`,
  and the files at the roots of `awslib14/` and `tupadr3/` are the same as before the change.
- Given `npm run docs:build`, then the `aws` manifest is its own lazy chunk, not part of the entry chunk. Journal the sizes
  of both, and of `dist/`.

**Observability:** N/A, no new observable operations. **Rollback:** Reversible.
