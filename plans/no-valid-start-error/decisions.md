# Decisions — no-valid-start-error (nvs)

## Auto-confirmed (unattended)

Planned unattended on 2026-12-15 from issue #263. The maintainer's ruling (2026-11-23, in the issue body) settles
the *what*: mirror the jar's library string API, no `DIVERGENCES.md` entry, no signed row. The 2026-12-15 comment
says upstream `1b659af4e` (our pin) names the missing marker. Each decision below took the planner's
recommendation; the rejected options and the evidence are recorded so the maintainer can audit them.

### D1. The comparison is `SourceStringReader#outputImage`, for every first-diagram entry point

**Question.** What do `renderSync` / `renderPagesSync` / `render` / `renderPages` return for a source with no closed
`@start…@end` block?

- **A (taken).** The jar's string-API error image. `SourceStringReader.java:174-177`: `if (blocks.size() == 0) {
  noValidStartFound(os, fileFormatOption); return null; }`. The message is `getNoValidStartMessage()`
  (`:265-270`): `"No valid @start/@end found, please check the version"` when `unclosedDiagramType == null`, else
  `"@start" + unclosedDiagramType + " without @end" + unclosedDiagramType`. The image is `noValidStartFound`
  (`:272-277`): `GraphicStrings.createForError(Arrays.asList(msg), fileFormatOption.isUseRedForError())` through
  `TextBlockExporter.builder(error, fileFormatOption, false).build().exportTo(os)`. This covers a source with no
  `@start` at all, too (ruling: "a source with no valid `@start…`/`@end…` block").
- **B (rejected).** Keep the Welcome panel. The ruling overrules it.
- **C (rejected).** Mirror pipe mode (`Pipe.java:236-285`, which appends `expectedEnd`). The ruling names the string
  API as the right comparison for a library that takes a string.

**Evidence.** `measurements/planning-probe-report.txt`: 11 jar rows with `blocks=0`, the message per row; ours draws
the Welcome panel (12 `compareSvg` diffs) on both rows probed.

### D2. `unclosedDiagramType` is computed in `splitRawBlocks`, exposed by a new `readBlockUmls`

**Question.** Where does the port learn the unclosed block's type?

- **A (taken).** At the end of `splitRawBlocks` (`src/core/BlockUmlBuilder.ts:179-210`), where upstream computes it
  at the end of its reader loop (`BlockUmlBuilder.java:142-147`): `if (current != null && current.isEmpty() ==
  false) { Matcher start = START_TYPE.matcher(current.get(0).getString().trim()); if (start.find())
  unclosedDiagramType = start.group(1); }`, `START_TYPE = Pattern.compile("^[@\\\\]start(\\w+)")` (`:68-69`).
  `splitRawBlocks` returns `{ blocks, unclosedDiagramType }`; a new export `readBlockUmls(source, options):
  BlockUmlBuilderResult` carries both (upstream's `getBlockUmls()` / `getUnclosedDiagramType()`). `buildBlockUmls`
  and `rawBlocksOf` keep their signatures and return `.blocks`.
- **B (rejected).** A separate `unclosedDiagramTypeOf(source)` that re-scans. A second pass over the document is a
  structural divergence from the one upstream loop, and it can disagree with the split on `@pause`/`!exit` lines.
- **C (rejected).** Change `buildBlockUmls`' return type. 73 test/script files call it (`grep -rln` at planning).

**Constraints the port must keep.**
- The regex is its own constant, `START_TYPE = /^[@\\]start(\w+)/` — case-sensitive and not lowercased. Do not
  reuse `RE_START_SUFFIX` (case-insensitive, lowercased): the jar prints `@startUML without @endUML`
  (`uppercase-startuml` row).
- `.trim()` is Java's: use `javaTrim` (`src/core/java-number-format.ts:40`), not JS `trim`.
- Only the LAST open block counts: a later `@start` resets `current` (`two-unclosed` row: `@startuml`).
- A closed block plus a trailing open one has `blocks.length === 1` and draws block 1 (`closed-then-unclosed`).
- Known structural gap, not this mission's: upstream splits the preprocessor's OUTPUT, the port splits raw lines
  (the `BlockUmlBuilder.ts` header explains the inversion). Record, do not fix.

### D3. The image is `noValidStartSvg` in `src/core/error/error-diagrams.ts`; `welcomeSvg` is deleted

**Question.** How is the image drawn?

- **A (taken).** `noValidStartSvg(unclosedDiagramType, options)`: `GraphicStrings.createForError([message], false)`
  (`src/core/klimt/shape/GraphicStrings.ts:179`) exported with `exportTo` (`src/core/UgDiagram.ts:139`) using the
  Builder's defaults: `backcolor = textBlock.getBackcolor()` (`TextBlockExporter.java:557`, `:570-572`),
  `margin = ClockwiseTopRightBottomLeft.none()` (`:558`), no scale, `ColorMapper.IDENTITY`, not handwritten.
  `useRed = false`: `new FileFormatOption(FileFormat)` passes `useRedForError = false`
  (`FileFormatOption.java:74-77`). `getNoValidStartMessage(unclosedDiagramType)` is a pure exported function.
  The prototype was byte-identical to the jar on both message kinds (report). `welcomeSvg` has no other caller once
  `src/index.ts` stops calling it (`grep` at planning), so it is deleted; `PSystemWelcome` and
  `renderPSystemWelcome` stay, used by `PSystemWelcomeFactory` (`@startuml`/`@enduml` with nothing between).
- **B (rejected).** A `PSystemError` page. Upstream draws no `PSystemError` here: no banner, no listing.
- **C (rejected).** A new export path. `exportTo` is already the port of `TextBlockExporter#exportTo` with
  `skinParam == null`.

### D4. `renderAll` keeps returning `[]` for a source with no closed block

**Question.** `renderAll` returns one SVG per block. What does it return for zero blocks?

- **A (taken).** `[]`, unchanged. `renderAll` mirrors iterating `getBlocks()`, which is empty; upstream has no
  "every block" string API that draws `noValidStartFound`. Reversible.
- **B (rejected).** `[noValidStartSvg(...)]`. That invents a page no upstream API draws for the block list.

### D5. The no-valid-start image does not notify the error-page observer

`setErrorPageObserver` fires only from `renderPSystemError` for `PSystemError` pages
(`src/core/error/error-renderer.ts:34-41`), and this image is not one. `tests/helpers/error-diagram.ts`
`expectNoErrorDiagram` must reject it, though: today it rejects the banner and the Welcome text, and a block-less
fixture would otherwise pass as "drawn". Add a marker for both message forms.

### D6. Rows live in `tests/fixtures/no-valid-start/`, held by `tests/integration/no-valid-start.test.ts`

Every `.puml` has its jar `.svg` beside it, rendered by `NoValidStartProbe.java` (checked in beside them, the
`tests/unit/salt/element/fixtures/PreferredDimensionProbe.java` precedent). The test asserts 0 `compareSvg(…,
'deterministic')` diffs through all four first-diagram entry points, the `repin-1b659af4e-fixtures.test.ts:45-48`
pattern. Upstream's fixture is `chart__T07.05-error-missing-endchart.puml` (renamed upstream from `R07.05`), with
its `---` front matter stripped as `VegaInputFile.java:100-125` strips it.
