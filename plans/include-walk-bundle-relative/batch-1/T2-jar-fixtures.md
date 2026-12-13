# T2: every archimate style include, against the jar

**Decisions:** D1, D2, D4. The ruling says nested files must work "for all the style includes", so each one gets a row.

**Read-set:** [../probes/](../probes/); `tests/helpers/jar-fixture-dir.ts`;
`tests/unit/docs-site/playground-render.test.ts:140-165` (the registry over the real packages);
`tests/helpers/sprite-assets-store.ts`; `tests/fixtures/embedded-diagram-3015/` as the layout to copy.

**Write-set:** `tests/fixtures/archimate-includes/*.puml` and `oracle/*.svg`; `tests/integration/archimate-includes.test.ts`.

## Work

1. Copy the probes to `tests/fixtures/archimate-includes/`. Render the oracles with
   `bash scripts/oracle-render.sh tests/fixtures/archimate-includes/oracle tests/fixtures/archimate-includes/*.puml`.
   Delete any `svek-*.dot` it leaves, and never edit an oracle.
2. Write the test against the **async** path: `render(source, { stdlibRegistry, assetStore, measurer })`, with
   `playgroundRegistry('/')` as the registry, `buildSpriteAssetsStore()` as the asset store and `DeterministicMeasurer`.
   Stub the global `fetch` so that any call fails the test: no archimate include may reach the network.
3. Compare with `compareSvg(…, 'deterministic')` and assert `diffs` equals `[]`, one `it.each` row per fixture.
4. Assert the two-step path too, for `root.puml`: `prepareIncludeStore` then `renderSync` gives the same string as `render`.
   That is what the playground runs.
5. `arch-local.puml` is an error pair. Assert that our SVG contains `Cannot resolve !include 'themes/shared_style.puml'` and
   that the oracle contains `Fatal parsing error`.

Confirm that the rows fail on T1's parent commit (`git stash` is not needed: check out the old `include-resolver.ts`, run,
restore), and journal it.

**Known gap, not a row here:** `$element(…)` from `ArchimateSequenceDiagramSupport` draws a participant with a sprite
stereotype, and our sequence engine omits the sprite. It reproduces with no include at all, at 43 diffs. The
`sequence-support` probe therefore uses plain participants. T4 files the gap.

## Acceptance

- Given the root file, `shared_style`, each of the five themes, the sequence file and the bundle's own example, when
  `render()` draws them, then each has 0 diffs against its jar oracle and `fetch` was never called. Amended (D1 amendment):
  the rows that name a theme make exactly one request, `shared_style.puml`.
- Given `$ARCH_LOCAL = %true()`, then both sides are error pages.
- Given the root fixture, then the two-step path and `render()` return identical strings.

**Observability:** N/A, no new observable operations. **Rollback:** Reversible.
**Commit:** `test(include): pin the archimate style includes to the jar`
