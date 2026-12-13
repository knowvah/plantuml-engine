# T4: documentation and the audit record

**Decisions:** D2, D4, D6.

**Read-set:** `docs/stdlib-remote.md:24-70` and both "Publish status" paragraphs, `planning/s4-stdlib-audit.md:113-200`,
`plans/si5b-stdlib/decisions.md:13-27`, `.github/workflows/docs.yml` (the `timeout-minutes` comment).

## Work

1. `docs/stdlib-remote.md`:
   - Add `awsRemote` to the bindings table, and fix "three remote manifests" where it is counted.
   - Replace the stale `stdlib-aws` size with the one T1 measured, dated. Leave the SI12 history sentence as history.
   - Rewrite both "Publish status" paragraphs: the packages are on npm. Say which version first carries `aws.remote` only
     as "the release after 0.4.0"; the number is not known until semantic-release runs.
   - The pinned-CDN recipe gains one sentence: jsDelivr serves npm packages up to 150 MB, and `stdlib-aws` is about 122 MB.
2. `planning/s4-stdlib-audit.md`: take `aws` out of the `awslib*` row and give it its own row (MIT glue, artwork terms not
   confirmed, source repo, "VENDOR-OK by maintainer ruling on #226"). Add a short dated correction that says why the old
   row was wrong.
3. `plans/si5b-stdlib/decisions.md` D2: append one dated line saying `aws` v1 is now packaged under the #226 ruling. Do not
   rewrite the original text.
4. `docs.yml` comment: the Pages artifact estimate, from T3's measured `dist/` size. Leave `timeout-minutes: 10` unless the
   measured local `docs:build` time argues otherwise.
5. `grep -rniE "legacy .?aws|aws.? v1|aws-v1"` over `docs`, `docs-site`, `planning`, `packages`, `tests`, `scripts` (skip
   `assets`, `node_modules`): fix every remaining statement that it is unavailable or deferred. `planning/next-missions.md`
   is T5's.

## Acceptance
- Given the grep in step 5, then no current-state document calls `aws` v1 unavailable, deferred or CC BY-ND.
- Given `docs/stdlib-remote.md`, then no sentence says the packages are unpublished.
- Given `npm test` and `npm run docs:build`, then both pass.

**Observability:** N/A, no new observable operations. **Rollback:** Reversible.
