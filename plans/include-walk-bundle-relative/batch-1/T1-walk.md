# T1: the walk ignores relative targets in bundle text

**Decisions:** D1, D2, D3.

**Read-set:** `src/core/include-resolver.ts:13-38` (module header) and `:180-382` (the walk);
`tests/unit/stdlib-registry-prefetch.test.ts:1-120`; `tests/unit/stdlib-remote-prefetch.test.ts:60-140`;
`DIVERGENCES.md`, section "Includes resolve from a synchronous `IncludeStore`". Read the Java that D1 cites before you
write the comment that quotes it.

**Write-set:** `src/core/include-resolver.ts`, `tests/unit/stdlib-registry-prefetch.test.ts`, `DIVERGENCES.md`.
`stdlib-remote-prefetch.test.ts` needed no change.

## Work

1. **Red.** In `stdlib-registry-prefetch.test.ts`, with the existing `uml`, `noFetch` and `BundleData` patterns, add the
   cases listed under Acceptance. The first three fail today with `unexpected network fetch for …`.
2. **Green.** `prefetchTarget`'s `next(content)` has two callers: the bundle path (`next(bundled)`, `:359`) and the fetched
   path (`next(content)`, `:366`). Only the first is bundle text. Suggested shape: an `inBundle` field on `WalkPath`, set by
   the caller of `next`, and one filter in `prefetchInner` next to the `undefined` filter. Use `stdlibPathOf` and
   `RE_URL_TARGET` to classify a target; do not write a second URL pattern.
3. Apply the filter to every kind of target that `targetOf` returns, `!includesub file!bloc` and a relative `!theme`
   included: the request would be relative to the host page in each case.
4. Comment the filter with D1's mechanism and its `file:line`, and why a miss is safe.
5. Correct the module header (`:22-29`) and the "OVER-FETCHES" bullet in `DIVERGENCES.md`: a fetch failure in a dead branch
   is still an error, except for a relative target inside a stdlib file, which is never fetched.
6. Run `npm run catalog:check`. Regenerate with `npm run catalog` only if it asks.

**Limits:** the file is at 464 lines and the hook blocks at 500. Functions stay under 30 NLOC and 5 parameters. No exported
name, type or signature changes.

## Acceptance

- Given a bundle file with `!if (%false())` / `!include themes/x.puml` / `!else` / `!include <lib/themes/x>` / `!endif`,
  when `prefetchIncludes` walks it with `noFetch`, then it resolves, the store has `<lib/themes/x>` and has no
  `themes/x.puml`.
- Given the same shape behind `!theme t from <lib/themes>`, then both `<lib/themes/puml-theme-t.puml>` and the bracketed
  file it names are in the store when the promise settles, even when the bracketed one answers last. Delay it with a
  deferred promise, not a timer. Today the swallowed theme failure settles the walk early and loses it (measured).
- Given a bundle file with `!includesub parts.puml!A`, then the fetcher is not called.
- Given a bundle file that includes `https://example.com/a.puml`, then the fetcher is called with exactly that URL, and its
  failure still rejects.
- Given `!include nothere.puml` in the user's own source, live or in a dead branch, then the walk still rejects with the
  fetcher's error (D3). Given a file fetched for the user's source that includes `b.puml`, then `b.puml` is fetched.

**Observability:** N/A, no new observable operations. **Rollback:** Reversible.
**Commit:** `fix(include): skip relative includes inside stdlib files`
