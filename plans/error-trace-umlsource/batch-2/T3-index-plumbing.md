# T3: trace-index plumbing

## Context

[decisions.md D2](../decisions.md#d2-a-refusal-carries-its-trace-index), D4 and the
[traps](../decisions.md#traps-found-by-the-prototype).

## Task

1. `collectStylesAndSkinparams` also returns the kept lines' indexes. Carry them through `flatten`, the fold and join of
   T1, `interiorOf` and `finalizeBlock` to `UmlSource.traceIndexes`. `dispatcher.ts#truncated` slices it.
2. `parse-refusal.ts`: the contract below. `refuse` accepts a number (today's callers) or a `RefusedLine`.
3. `skin-command.ts` and `style-command.ts`: the cut refusals carry an index. Record the index of the hoisted line when
   the collector takes it (for a `<style>` sheet, the faulty line's, else the opener's). Do not search the text.
4. `index.ts#astOf` copies the index and the noise flag onto `DiagramRefusal`.
5. The T2 builder uses `traceIndex` when present, over the noise-free list when flagged. Share one noise test with
   `PSystemBasicFactory.ts`, `PSystemSingleLineFactory.ts` and `dot/parser.ts`.

## Write-set

`src/core/preprocessor-collector.ts`, `src/core/preprocessor.ts`, `src/core/uml-source-lines.ts`,
`src/core/BlockUmlBuilder.ts`, `src/core/block-extractor.ts`, `src/core/uml-source-of-block.ts`,
`src/core/dispatcher.ts`, `src/core/parse-refusal.ts`, `src/core/skin-command.ts`, `src/core/style-command.ts`,
`src/core/error/error-diagrams.ts`, `src/index.ts`, and their tests.

## Read-set

`src/core/preprocessor-collector.ts:405-432`, `src/core/style-command.ts:60-110`, `src/core/skin-command.ts:60-130`,
`core/UmlSource.java` (`removeInitialNoise`), `command/PSystemCommandFactory.java` (`executeFewLines`, `traceUpTo`).

## Interface contract (consumed by T4, T5, T6)

```ts
interface UmlSource { readonly traceIndexes?: readonly number[] } // parallel to `lines`, into BlockUmlOk.sourceLines
interface RefusedLine {
  readonly line: number;                     // unchanged meaning
  readonly traceIndex?: number | undefined;  // last line the failing command consumed
  readonly noiseFree?: boolean | undefined;  // D4: the index is into the noise-free source
}
interface ParseRefusal extends RefusedLine { /* as today */ }
function refuse(kind, at: number | RefusedLine, consumed, message, commandScore?): ParseRefusal;
function refusedAt(source: UmlSource, i: number): RefusedLine; // interior index i
```

## Acceptance

- Given a hoisted `skinparam` between two body lines, then `traceIndexes` skips its index.
- Given a procedure called twice, then its body lines have distinct indexes.
- Given a failing `skin` line inside an include, then the page ends on that line.
- Given a hand-built source with no `traceIndexes`, then today's behaviour holds.

## Quality bar

As T1. Observability: N/A. Rollback: Reversible.

Commit: `feat(core): carry each refusal's index in the parsed source` · `Refs: #287`.
