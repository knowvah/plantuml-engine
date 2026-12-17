# T1 — capture `unclosedDiagramType` at the end of the split

**Context.** Upstream's reader loop ends by recording the type of a block that opened and never closed
(`~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/BlockUmlBuilder.java:142-147`, regex `:68-69`,
getter `:157-159`); `SourceStringReader` reads it (`SourceStringReader.java:107-108`). The port's loop is
`splitRawBlocks` (`src/core/BlockUmlBuilder.ts:179-210`) and records nothing. Decision: [D2](../decisions.md).

**Task.** TDD: write the unit test first, see it fail, then:
1. Add `START_TYPE = /^[@\\]start(\w+)/` (cite `BlockUmlBuilder.java:68-69`). Case-sensitive, not lowercased; do
   not reuse `RE_START_SUFFIX`.
2. Add a helper `unclosedDiagramTypeOf(current: readonly StringLocated[] | undefined): string | undefined`:
   `undefined` when `current` is `undefined` or empty; else `START_TYPE.exec(javaTrim(current[0].getString()))?.[1]`
   (`javaTrim` from `src/core/java-number-format.ts:40`, Java `String#trim`). Cite `:142-147`.
3. `splitRawBlocks` returns `{ blocks, unclosedDiagramType: unclosedDiagramTypeOf(current) }` after its loop.
4. Export `interface BlockUmlBuilderResult { readonly blocks: BlockUml[]; readonly unclosedDiagramType: string |
   undefined }` and `readBlockUmls(source, options?): BlockUmlBuilderResult` (JSDoc `@see` to
   `BlockUmlBuilder.java#getBlockUmls` and `#getUnclosedDiagramType`). `buildBlockUmls` becomes
   `readBlockUmls(source, options).blocks`; `rawBlocksOf` returns `splitRawBlocks(...).blocks`. Neither signature
   changes (stop 2). Update the `buildBlockUmls` doc comment, which says the unclosed block is DISCARDED: it still
   is, but its type is kept.
5. `npm run catalog`.

**Complexity hook.** `splitRawBlocks` is CCN 13 today (lizard at planning); the hook blocks any write to the file
while it is over 10. Do not split upstream's one loop to satisfy it (CLAUDE.md "Do not refactor while porting").
Add the repo's `// #lizard forgives` comment with the metric-specific form, placed after every nested closure in
the function, per `.agent-notes/N16-lizard-forgive-nested-closures.md`; journal the placement.

**Write-set.** `src/core/BlockUmlBuilder.ts`, `tests/unit/core/BlockUmlBuilder-unclosed-type.test.ts` (Create),
`docs/catalog.md` (generated).

**Read-set.** `src/core/BlockUmlBuilder.ts:1-60,110-210`; `BlockUmlBuilder.java:63-160`;
`tests/unit/core/BlockUmlBuilder-yaml-header.test.ts` (test style); `measurements/planning-probe-report.txt`.

**Interface output (consumed by T2).**
```ts
export interface BlockUmlBuilderResult {
  readonly blocks: BlockUml[];
  /** `null` upstream -> `undefined`: no block was left open at EOF. Case kept (`UML` in `@startUML`). */
  readonly unclosedDiagramType: string | undefined;
}
export function readBlockUmls(source: string, options?: PreprocessOptions): BlockUmlBuilderResult;
```

**Acceptance (Given/When/Then; each row is a test).**
- Given `@startchart\nh-axis [A, B, C]\nbar [1, 2, 3]\n`, when `readBlockUmls`, then `blocks` is `[]` and
  `unclosedDiagramType` is `'chart'`.
- Given `@startUML\nAlice -> Bob\n`, `\\startchart\n…`, `   @startmindmap\n* root\n`, `@startuml(id=foo)\n…`, then
  the type is `'UML'`, `'chart'`, `'mindmap'`, `'uml'` (the planning rows).
- Given `@startjson\n{"a": 1}\n@startuml\nA -> B\n`, then the type is `'uml'` (the last open block).
- Given `hello there\n` or `''`, then the type is `undefined`; given `@startuml\nA -> B\n@enduml\n`, then
  `blocks.length` is 1 and the type is `undefined`.
- Given `@startuml\nA -> B\n@enduml\n@startuml\nB -> C\n`, then `blocks.length` is 1 and the type is `'uml'`.

**Quality bar.** Every new constant and function cites its upstream `file:line`. README gates green.

Observability: N/A — no new observable operations. Rollback: Reversible (revert the commit).
Commit: `feat(core): record the unclosed block's diagram type, as upstream does`, footer `Refs: #263`.
