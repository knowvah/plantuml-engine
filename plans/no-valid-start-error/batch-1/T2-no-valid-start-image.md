# T2 — draw the no-valid-start image at the three first-diagram sites

**Context.** `src/index.ts:358` (`renderPagesSync`), `:396` (`render`) and `:418` (`renderPages`) return
`welcomeSvg(options)` when the document has no closed block. The jar's string API draws
`noValidStartFound` (`SourceStringReader.java:174-177,265-277`). Decisions: [D1](../decisions.md),
[D3](../decisions.md), [D4](../decisions.md), [D5](../decisions.md), [D6](../decisions.md).

**Task.** TDD: move the fixtures and write both tests first, see them fail on the Welcome panel, then:
1. `mkdir -p tests/fixtures/no-valid-start`, then
   `git mv plans/no-valid-start-error/measurements/fixtures/* tests/fixtures/no-valid-start/` (12 `.puml`, 12 jar
   `.svg`, `NoValidStartProbe.java`). Re-render the 12 oracles with the README's string-API command into a temp
   dir and `cmp` them against the moved ones; journal the result. Fix the probe's usage comment to its new path.
2. In `src/core/error/error-diagrams.ts`:
   - `getNoValidStartMessage(unclosedDiagramType: string | undefined): string`, pure, exported; the two strings as
     named constants with `SourceStringReader.java:265-270` cited.
   - `noValidStartSvg(unclosedDiagramType: string | undefined, options?: RenderOptions): string`:
     `GraphicStrings.createForError([getNoValidStartMessage(t)], USE_RED_FOR_ERROR)` with
     `USE_RED_FOR_ERROR = false` (cite `FileFormatOption.java:74-77`), exported through `exportTo` /
     `stringBounderFor` / `builderBackcolor` (`src/core/UgDiagram.ts:90-160`) with
     `ClockwiseTopRightBottomLeft.none()`, `scale: undefined`, `ColorMapper.IDENTITY`, `isHandwritten: false`
     (cite `TextBlockExporter.java:549-573`), measured with `errorMeasurer(options)`. It does not notify the
     error-page observer (D5).
   - Delete `welcomeSvg` and its now-unused imports (`grep -rn welcomeSvg src tests scripts` must be empty).
     Keep `PSystemWelcome` and `renderPSystemWelcome`: `PSystemWelcomeFactory` uses them.
3. In `src/index.ts`, the three sites call `readBlockUmls` and return `noValidStartSvg(unclosedDiagramType,
   options)` (wrapped in `[...]` where the site returns pages). `renderAll` is unchanged (D4). Keep the file at or
   under 500 lines.
4. Flip the Welcome pins for a block-less source, rewriting their comments with the Java citation:
   `tests/integration/sequence.test.ts:110-125` and `tests/e2e/rendering.spec.ts:146-159` now expect
   `No valid @start/@end found, please check the version`. In `tests/helpers/error-diagram.ts`, add
   `NO_VALID_START_MARKERS` (both message forms; for the `@start…` form match ` without @end`) and make
   `expectNoErrorDiagram` reject them (D5); fix the `WELCOME_MARKER` doc comment, which says the Welcome panel is
   what a block-less source renders.
5. Run the full `npm test`; flip any other test that pins the Welcome panel for a block-less source (journal each).
6. `npm run catalog`.

**Tests.**
- `tests/integration/no-valid-start.test.ts` (Create): for every `tests/fixtures/no-valid-start/*.puml`, a
  "has its jar SVG" check, then `compareSvg(ours, jar, 'deterministic').diffs` is `[]` for `renderSync`,
  `renderPagesSync(...)[0]` (and `length === 1`), `await render`, `(await renderPages)[0]`, measured with
  `new DeterministicMeasurer()`. Plus `renderAll` on `no-start` and on `chart__T07.05-error-missing-endchart`
  resolves to `[]`. Header cites the ruling (#263) and `SourceStringReader.java:174-177`.
- `tests/unit/core/error/no-valid-start-message.test.ts` (Create): `getNoValidStartMessage(undefined)`,
  `('chart')`, `('UML')` give the three exact strings.

**Write-set.** `src/core/error/error-diagrams.ts`, `src/index.ts`, `tests/fixtures/no-valid-start/*` (Create, via
`git mv`), `tests/integration/no-valid-start.test.ts` (Create),
`tests/unit/core/error/no-valid-start-message.test.ts` (Create), `tests/integration/sequence.test.ts`,
`tests/e2e/rendering.spec.ts`, `tests/helpers/error-diagram.ts`, `docs/catalog.md`.

**Read-set.** `src/index.ts:330-420`; `src/core/error/error-diagrams.ts:1-60,140-187`;
`src/core/klimt/shape/GraphicStrings.ts:160-200,280-300`; `src/core/UgDiagram.ts:50-160`;
`SourceStringReader.java:174-177,258-277`; `GraphicStrings.java:81-98`; `TextBlockExporter.java:545-575`;
`tests/unit/repin-1b659af4e-fixtures.test.ts` (pattern); `measurements/planning-probe-report.txt` (the prototype
call, verbatim).

**Interface input.** `readBlockUmls` / `BlockUmlBuilderResult` from T1.

**Acceptance.**
- Given `chart__T07.05-error-missing-endchart.puml`, when `renderSync` with `DeterministicMeasurer`, then
  `compareSvg` against its jar SVG has 0 diffs and the only `<text>` is `@startchart without @endchart`.
- Given `no-start.puml` or `empty.puml`, when each of the four entry points renders it, then 0 diffs and the text
  is `No valid @start/@end found, please check the version`.
- Given `closed-then-unclosed.puml`, when rendered, then block 1 draws (0 diffs, `data-diagram-type="SEQUENCE"`).
- Given a block-less source, when `renderAll`, then `[]`.
- Given `expectNoErrorDiagram` on the new image, then it fails.

**Quality bar.** Every new constant cites upstream `file:line`. README gates green, `test:e2e` included.

Observability: N/A — no new observable operations. Rollback: Reversible (revert the commit).
Commit: `fix(error): draw the jar's no-valid-start image, not the Welcome panel`, footer `Refs: #263`.
