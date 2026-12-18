# T1: the located `UmlSource` on `BlockUmlOk`

## Context

Upstream hands every factory one `UmlSource`, whose lines keep their locations. This port keeps only its strings, as
`BlockUmlOk.seedSource`. See [decisions.md D1](../decisions.md#d1-one-located-umlsource-and-the-seed-is-read-off-it).

## Task

1. `foldStdlibSprites` takes and returns `StringLocated[]` (a compiled line keeps its head's location).
2. `uml-source-lines.ts`: a located form of `umlSourceSeedLines` (`Jaws` split, `loadInternal`, `patchBase64Line`). A
   joined line takes the location of its last part (`core/UmlSource.java`, `loadInternal`). Reuse `mutateExpands1`
   (`preprocessor-failure.ts`); mind the import cycle (it imports `uml-source-lines.ts`).
3. `PreprocessorResult.dataLines` becomes the located list, or sits beside it as its strings. Pick one derivation.
4. `BlockUmlOk.sourceLines: readonly StringLocated[]`; `seedSource` is `sourceLines.map((s) => s.getString())`.

No behaviour changes in this task.

## Write-set

`src/core/tim/stdlib-sprite-compile.ts`, `src/core/uml-source-lines.ts`, `src/core/preprocessor.ts`,
`src/core/preprocessor-failure.ts`, `src/core/BlockUmlBuilder.ts`, and their tests
(`tests/unit/core/uml-source-lines.test.ts`, `tests/unit/core/tim/stdlib-sprite-compile.test.ts`).

## Read-set

`src/core/preprocessor.ts:115-125,395-489`, `src/core/BlockUmlBuilder.ts:78-115,312-360`, upstream `jaws/Jaws.java:59-115`,
`core/UmlSource.java:120-160,300-370`.

## Interface contract (consumed by T2, T3)

```ts
interface BlockUmlOk {
  /** Upstream's `UmlSource.source`: `@start` first, `@end` last unless a conditional swallowed it. */
  readonly sourceLines: readonly StringLocated[];
  readonly seedSource: readonly string[]; // sourceLines' text
}
```

## Acceptance

- Given a block with a comment, a `!define` and a blank line, when built, then `sourceLines` is the jar's list and each
  entry's position is its own document line.
- Given `A -> B : a%breakline()c`, then two entries share one location.
- Given `@startuml` and a line ending in `\` that came from an include or a macro, then one entry holds the joined text
  at the second line's location; given `@startmindmap`, then two entries.
- Given a stdlib sprite include, then the sprite is one compiled entry.
- Every existing seed and `seedSource` test passes unchanged.

## Quality bar

Functions at most 30 NLOC, CCN 10. Exact-value assertions. Observability: N/A, no new observable operations.
Rollback: Reversible.

Commit: `refactor(preproc): keep the line locations of the UmlSource list` · `Refs: #287`.
