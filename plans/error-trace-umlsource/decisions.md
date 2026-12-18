# Decisions: error-trace-umlsource (etu, #287, #371)

Java paths are under `~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/`. Open them again before you
rely on a line here.

## The mechanism

1. `BlockUml.java:150-161`: `data` is TimLoader's result list after `Jaws.mutateExpands1`.
2. `PSystemBuilder#createPSystem`: `UmlSource.createWithRaw(source, types.contains(SEQUENCE), rawSource)`, then
   `patchBase64()`. `UmlSource#loadInternal` joins ending-backslash lines and keeps the **last** line's location.
3. `version/IteratorCounter2Impl.java`: `next()` adds the line to `trace`. `PSystemCommandFactory#executeFewLines`
   hands `it.getTrace()` to the error, cut by `traceUpTo` only when the command names an `errorLocation`. So the trace
   ends on the **last line the failing command consumed**.
4. `error/PSystemError.java`: `getLastLine()` is the last trace entry. `getTextFromStack` prints its location and each
   parent's. `getTextFullBody` lists the trace (5 + 20 lines when over 40). `getTotalLineCountLessThan5()` counts the
   `UmlSource`. `score()` is `trace.size() * 10 + singleError.score()`.

Ours (`src/core/error/error-diagrams.ts`, `errorSvg`) lists `umlSourceOf(readLines(source))`, the raw lines.
`renderBlockPages` (`src/index.ts`, the async path) passes `umlSource.lines.join('\n')`: no `@start` line, hoisted lines
missing, positions restarted at 0.

## Auto-confirmed (unattended)

### D1. One located `UmlSource`, and the seed is read off it

- **Question:** where does the error page get the preprocessed lines and their locations?
- **A (chosen):** `BlockUmlOk` carries the located list that upstream's `UmlSource.source` is (steps 1 and 2 above),
  built in the preprocessor and `uml-source-lines.ts`. `seedSource` becomes its `getString()`s, so there is one
  derivation. `foldStdlibSprites` and `loadInternal` work on `StringLocated`.
- **B (rejected):** filter comments out of the raw lines in `errorSvg`. It fixes the two issue rows and leaves
  `!define`, `!procedure`, `!include`, `!theme` and the Welcome count wrong (`unknown/jigapa-14-fese403`,
  `unknown/xifefo-08-gubu704`, `factories/cov-help-theme-cmd`).
- **C (rejected):** a second located list beside `seedSource`. Two derivations of one upstream list drift.
- **Evidence:** 12 more rows match the jar from this alone, with none lost.

### D2. A refusal carries its trace index

- **Question:** how does the page know where to cut the list?
- **A (chosen):** `UmlSource.traceIndexes` (parallel to `lines`) gives each interior line its index in the D1 list.
  `ParseRefusal` and `DiagramRefusal` carry an optional `traceIndex`, the index of the last line the failing command
  consumed. The page lists `source.slice(0, traceIndex + 1)`. Hand-built sources have no indexes and fall back to
  today's position search.
- **B (rejected):** find the line by `refusal.line`. The frames do not agree: `linePositions` is the line's own
  position (an included line's is its position in the fragment), the style and skin cuts use the root document
  position, and activity passes an interior index. Several lines also share a position. Neither the first nor the last
  match gives the jar's trace across `proc-twice`, `foreach-mid`, `inc-mid`, `state-inc` and `breakline-mid`
  (now in `tests/fixtures/error-trace/`, each against its jar oracle); the exact index does on all of them.
- **C (rejected):** put every position in the list's frame. `codeLine`, `data-source-line` and style ordering read
  document positions.
- **Consequences:** about 25 engine files change at their `refuse(...)` calls. `refusal.line` keeps its meaning.

### D3. Every failure inside a block draws from the block

`renderPagesSync` and `renderBlockPages` both hand the `BlockUmlOk` to the error builder. The raw-source `errorSvg`
stays only for failures with no block: a non-string source, a failed include prefetch, `renderSync`'s `!include`
refusal. Rejected: fixing only `renderSync`, because `render()` is the main entry point and is wrong today. The survey
never saw that, since it renders through `renderSync`. `emptySvg` reads the D1 list too
(`PSystemCommandFactory.java:154-158`); `unknown/pevoma-08-vido726` and #371 need it.

### D4. `PSystemBasicFactory` and `PSystemSingleLineFactory` refuse over the noise-free source

Both start with `source = source.removeInitialNoise()`, so their page's source (the Welcome count) and trace both
exclude the leading noise lines that method drops. A refusal from them says so, and its `traceIndex` is in the
noise-free frame. `diagrams/dot/parser.ts` mirrors the same base. Row: `unwind-U2/skinparam-only`. Rejected: one frame
for every factory, which lists and counts lines those two never saw.

### D5. A final error lands on index 1

`finalizeDiagram` (`PSystemCommandFactory`) calls `it.next()` after the pass loop has reset the iterator to just past the
start line. The trace is the start line and the line after it, whatever the interior's first line is. Row:
`salt/mode-line-is-data`. Check the no-`@end` case in the Java: there the loop may not reset. Rejected: the first
interior line, which is later than index 1 when leading lines were hoisted.

### D6. The preprocessor-failure trace folds stdlib sprites

The jar's stdlib holds a sprite as one compiled line, so `TContext#debug` does too. `foldStdlibSprites` already does this
for the result list by line location; apply it to the failure trace. Rejected: leave the sprite rows listed, which
differs from the jar. Rows: `unknown/teruzi-64-mitu401`, `unknown/vikinu-17-dano008`.

### D7. `refusalScore` is `trace.size() * 10 + score`

- **Question:** does the merge keep scoring by `consumed`, whose scale differs per engine (`i`, `i + 1`, a position)?
- **A (chosen):** score `(traceIndex + 1) * 10 + commandScore` when the index is there, else `consumed`.
  `PSystemError.java`, `score()`.
- **B (rejected):** leave it. The wrong engine then owns the page, and the listing stops on the wrong line
  (`inc-mid`, `proc-twice`, `c4/gikaju-64-bari602`).
- **Order matters:** it must land **after** every refusal carries an index, cuts included. With the cuts still
  unindexed the two scales mix and `unwind2-S8/skin-class-after-reddress` is lost (measured).
- **Evidence:** 8 more rows match, none lost once the cuts are indexed.

### D8. Scope

- **In:** #287 and #371 (same mechanism; `classy` drops to footer diffs only).
- **Out:** #286 (`map` span in description, held), #372 (the "Fatal crash error" page, its own issue), and
  `PSystemErrorUtils#checkBasicError` (the "This looks like a DOT diagram" pages, about 22 corpus rows, unported).

## Traps found by the prototype

- **`refusalLineOf` is not only for refusals.** Seven files also build a `LineLocationImpl` from it
  (`ListSpriteDiagramFactory`, `activity-legacy`, `cheneer`, `timing`, `wire`, `ebnf`, `regex`), which reaches
  `data-source-line`. Keep it returning a number and add a separate function for refusals. The prototype changed its
  type and drew `data-source-line="[object Object]"`.
- **Multi-line commands:** `refuse('execution', refusalLineOf(source, i), nextIndex, …)` names the opener. The trace
  ends at `nextIndex - 1` (mechanism 3).
- **Index through the folds:** interior lines are a subset of the list (styles and skinparams are hoisted), a folded
  sprite's lines share one index, and a joined line takes the index of its last part. Carry indexes through
  `collectStylesAndSkinparams`, `interiorOf`, `finalizeBlock`'s blank trim and `dispatcher.ts#truncated`. Never recover
  them by object identity: one procedure body's lines can repeat.

## Operational readiness (Phase 4, auto-confirmed)

- **Observability:** N/A. A library; no new observable operations.
- **Rollback:** Reversible (revert the squash commit; `error-trace-umlsource/pre-squash` keeps task history).
- **Scale:** one extra list per block, the size of the preprocessed source. No extra parse.
- **On-call:** N/A.
- **Compatibility:** no signature or `dist/*.d.ts` change. Error pages change content, toward the jar. `render()`'s
  change most.

## Pre-flight (planning, 2026-12-17 at `13a528eb1`)

- `feature/parity-queue` checked out; tree clean apart from `.plan-mission-progress.md`.
- `npm test -- --maxWorkers=4`: 2585 files passed, 1 skipped; 58503 passed, 5 expected fail, 7 skipped, 28 todo; exit 0.
- `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm run build`: exit 0.
- Tests that went red on the prototype, so expect them: the two #287 rows of `object-colour-refusal` ("move it to
  ERROR_PAGE"); `late` and `late-unknown` of `activity-swimlane-keyword` (T6); 12 exact-shape refusal pins in
  `tests/unit` (`PSystemSingleLineFactory`, `dot/parser`, `factories/PSystemBasicFactory`, and the `OpenIconic`,
  `ListOpenIconic`, `License` and `Version` factory tests) in T4; and `legacy-leaf-images`, which is the trap above and
  must **stay green**.
