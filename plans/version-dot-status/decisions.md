# Decisions

The rulings (2026-11-13 on #182, extended to `version` on 2026-11-23, #232) settle the page text. These decisions are
about how it lands.

**D1. One `addDotStatus`, under upstream's name, and the old arm is deleted.**

- _Context:_ upstream's `createShowVersion` and `createTestDot` both call `GraphvizUtils.addDotStatus(strings, true)`
  (`PSystemVersion.java:175`, `:238` at the pin). Ours calls `addDotStatus` from one and `addDotVersionStatus` from the
  other.
- _Decision:_ keep the name `addDotStatus` with the body `addDotVersionStatus` has today, and call it from both pages.
  Delete:
  - `addDotVersionStatus` and `getTestCreateSimpleFile`;
  - the constants `TEST_DOT`, `TEST_ENGINE`, `RED`, `BOLD`, `EMPTY_FILE` and `UNREADABLE_SVG`;
  - the imports of `renderSvg`, `withEngineMessagesDropped` and the side effect of `core/dot-engine-measurer.js`.
- _Consequences:_ the page no longer runs a layout. The modules that do lay out install the measurer themselves
  (`src/core/graph-layout.ts`, `src/diagrams/dot/layout.ts`, `src/diagrams/json/record-label.ts`), so dropping this import
  takes nothing from them. `withEngineMessagesDropped` stays: `graph-layout.ts` uses it.

**D2. Every other line of the page stays.** The blank before the block (java:173) and after it (java:176), the four
label lines, the omitted JVM block, the port credit and the logo are not in the ruling. The page is eight lines:

| # | Line |
|---|---|
| 1 | `<b>plantuml-engine</b> ""<versionString()>""` |
| 2 | `<b>Git Commit</b> ""<COMMIT>""` |
| 3 | `<b>Build Time</b> ""Unknown compile time""` |
| 4 | `<b>License</b> ""MIT""` |
| 5 | blank |
| 6 | `<b>@knowvah/dot-engine</b> ""<DOT_ENGINE_VERSION>""` |
| 7 | blank |
| 8 | `<b>TypeScript port</b> ""Scott Seely (sseely)""` |

**D3. The row is `authored-utility/cov-version`, and its pin goes up by hand.**

- The id has no `svg-` prefix, because `emitter.golden.test.ts` reads `parity-<type>.json` for `svg-<type>` ids and there
  is no `parity-utility.json` (vkt D6).
- The pin goes from 79 diffs, weighted 120, to 97 and 130. The ratchet lets no score rise, so the row moves in the same
  commit as the code. The ruling is the reason for the rise, and the row's `reason` says so.
- Edit the JSON as text. Do not run `build-authored-baseline.mts --write`: its `SPECS` lag the committed file, and a
  full write would rewrite about 21 other rows (`.agent-notes/vkt-T2a.md`).

**D4. `DIVERGENCES.md` keeps its headings.** Source comments and older notes cite "Key tools and `testdot` describe
plantuml-engine" and "`version` page prints the port's own environment" by name. The first one's body takes in `version`.
The second keeps what is still platform-forced (no JVM, no environment) and points to the first for the Graphviz block.

**D5. No full survey.** No corpus row has a `version` line, and only this page's lines change in `src/`. The authored
ratchet measures every authored utility row, and `npm test` runs every engine's pinned goldens.

## Operational readiness

- **Observability:** N/A. No operation is added.
- **Rollback:** Reversible. Revert the squash commit.
- **Scale, on-call:** N/A. The page does less work than before: it no longer runs a layout.
- **Backwards compatibility:** no API or option change. One informational page changes its text, by ruling.

## Auto-confirmed (unattended)

Nobody was present on 2026-12-13, so these were taken as recommended. Each is open to review.

| Decision | Rejected | Evidence |
|---|---|---|
| D1 one function, upstream's name | Keep `addDotVersionStatus` and call it twice: loses upstream's name. Leave the old arm uncalled: ruling 3 says not to port dead code | #232 "one implementation, as upstream's `addDotStatus`" |
| D2 only the block changes | Drop the blanks too: upstream adds them outside `addDotStatus` (java:173, :176) | The Java at the pin |
| D3 hand edit of one row | A full `--write` | `.agent-notes/vkt-T2a.md` |
| D4 headings kept | Rename the #182 heading to name `version`: every citation would have to move | `grep -rn "describe plantuml-engine"` |
| D5 no survey | A survey of every engine | No `version` line in `tests/corpus` or `~/git/pdiff` |
| Serial, inline tasks | Subagents | T2 needs T1's measurement; two small tasks |
