# T3: the playground draws archimate

**Decisions:** D1, D4.

**Read-set:** `tests/e2e/playground-stdlib.spec.ts:36-45` and `:115-121`; `docs-site/playground.md:15-35`;
`docs-site/.vitepress/theme/playground-render.ts` (no change expected).

**Write-set:** `tests/e2e/playground-stdlib.spec.ts`, `docs-site/playground.md`.

## Work

1. Make `draws an archimate bundle diagram` a `test`. Delete the "Needs a ruling" comment above it, and rewrite the comment
   above `ARCHIMATE_DIAGRAM`, which says the walk fails.
2. In that case, also record requests and assert that none has a path ending in `themes/shared_style.puml`.
3. Add a case for a theme: `!theme archimate-saturated from <archimate/themes>` with a plain `rectangle`. Assert its label.
   The label must also be in the oracle SVG for the same source.
4. `docs-site/playground.md:24`: the `archimate` row becomes `one chunk`, like its neighbours. Keep the sentence about
   missing sprite artwork (#227): it is still true.
5. Run `npm run test:e2e` and `npm run docs:build`.

## Acceptance

- Given the playground, when the archimate source is entered, then `Competency` is drawn once as a whole label.
- Given that render, then no request for `themes/shared_style.puml` was sent.
- Given `grep -rn '228' docs-site tests/e2e`, then nothing says archimate fails.

**Observability:** N/A, no new observable operations. **Rollback:** Reversible.
**Commit:** `docs(playground): draw archimate diagrams in the playground`
