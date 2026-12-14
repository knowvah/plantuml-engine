# T1: one `addDotStatus`

**Decisions:** [D1, D2, D3](../decisions.md).

## Read first

- Upstream, at the pin: `GraphvizUtils.java:83-158`, `PSystemVersion.java:155-185` and `:234-240` (the README has the
  `git show` form).
- `src/diagrams/version/PSystemVersion.ts`: the header, the constants from `LAYOUT_ENGINE` to `UNREADABLE_SVG`,
  `getTestCreateSimpleFile`, `addDotStatus`, `addDotVersionStatus`, `createShowVersion`, `createTestDot`.
- `tests/unit/version/PSystemVersion.test.ts`: the `vi.mock` at the top and the two `createShowVersion` blocks.
- `.agent-notes/vkt-T2a.md`.

## Do

1. **Red.** In `PSystemVersion.test.ts`:
   - the lines test expects D2's eight lines, with `DOT_ENGINE_VERSION` imported, not typed;
   - a new test: the `version` page and the `testdot` page hold the same Graphviz line;
   - "lays out `getTestCreateSimpleFile`'s graph" becomes "runs no file-generation probe (ruling 4)" and expects
     `engine.calls` to be empty, as the `testdot` block does;
   - delete the tests of the probe's messages (empty file, no `<svg`, a thrown error), and the mock's `renderSvg`
     override that only they used;
   - geometry: 20 text runs; line 6 is label, space and monospace value at the jar's `GraphViz` line (x 5, y 74.333,
     weight 700); the closing blank is one step higher than the jar's; the height is seven lines less than the jar's
     (107) and the logo sits at height - 77.

   In `PSystemVersionFactory.test.ts`, the version-page test looks for `DOT_ENGINE_VERSION` in a monospace run and for
   the absence of `Installation seems OK`. Run both files and see them fail for these reasons.
2. **Green.** Apply D1 in `PSystemVersion.ts`. The surviving JSDoc on `addDotStatus` cites `GraphvizUtils.java:83-158`
   and says what is not printed and why, per arm: `useVizJs` (java:93-108), the INSECURE lines, the version checks
   (ruling 3), the probe (ruling 4), the `ExeState` errors. It names both rulings' dates: 2026-11-13 and 2026-11-23.
3. Correct the text that is no longer true:
   - `PSystemVersion.ts`: the header's `version` and `testdot` paragraphs, the `LAYOUT_ENGINE` comment ("names the engine
     without one"), and the `createShowVersion` citation (java:155-185);
   - `src/core/version.ts`: `DOT_ENGINE_VERSION` is printed by `version` and `testdot`;
   - both test files' headers.
4. Run `npm run catalog`. Commit `docs/catalog.md` if it changed.
5. **Re-pin.** Measure with `build-authored-baseline.mts` without `--write`, and `diff` its output against
   `/tmp/vds-authored-base.txt`: only `cov-version` may move. In `authored-baseline.json`, edit as text:
   - `cov-version`: the new score and diff count (130 and 97 at planning), today's `measuredAt`, the base sha as
     `measuredAgainstCommit`, and a reason that names the mechanism with `file:line` on both sides, the two rulings, and
     why the score rose (one line fewer, so the runs pair differently);
   - `cov-testdot` and `cov-testdot-upper-trailing`: only `addDotVersionStatus` to `addDotStatus`, with its new line
     number, in the reason.

   Make the same text changes in the tool's `SPECS`.
6. Run the version unit tests and the authored ratchet. Read the counts.
7. Commit: `fix(version): share the testdot graphviz block`, footer `Refs: #232`.

## Interface contract (read by T2)

`cov-version`'s final `diffCount` and `weightedScore`, and its page size, in the journal.

## Acceptance

- Given `version`, when rendered, then its lines are D2's eight.
- Given `version` and `testdot`, when both are built, then the Graphviz line is the same string and the layout engine was
  never called.
- Given `testdot`, when rendered, then its SVG is byte-identical to the base's.
- Given the authored rows, when measured, then only `cov-version` differs from the base.
- Given `grep -n "addDotVersionStatus\|getTestCreateSimpleFile" -r src tests`, then nothing names them as code that
  exists here.

Observability: N/A, no new observable operations. Rollback: Reversible.
