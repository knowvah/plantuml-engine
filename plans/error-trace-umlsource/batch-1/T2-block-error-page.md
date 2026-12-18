# T2: error pages drawn from the block

## Context

`errorSvg(source, …)` lists raw lines; the async path hands it the interior only.
See [decisions.md D3, D6](../decisions.md#d3-every-failure-inside-a-block-draws-from-the-block).

## Task

1. `error-diagrams.ts`: a builder that takes a `BlockUmlOk` and the thrown value. Its source is `block.sourceLines`.
   Until T3 gives an index, find the line by **root** document position, first match, as `documentPositions`
   (`preprocessor.ts`) computes it; with no match, the last line.
2. `index.ts`: `renderPagesSync` and `renderBlockPages` use it for any throw after the block was built. The file is at
   497 lines, so move code out rather than squeeze it.
3. `emptySvg` reads `sourceLines` for its source, start line and trace.
4. `preprocessorErrorSvg` folds stdlib sprites in the trace (D6).
5. Fix the stray double doc comment above `DiagramRefusal` while you are there, and the JSDoc of `errorSvg`, which now
   serves only failures with no block.

## Write-set

`src/core/error/error-diagrams.ts`, `src/index.ts`, `src/core/preprocessor.ts` (export only),
`tests/unit/core/error/PSystemError.test.ts`, a new `tests/unit/core/error/block-error-page.test.ts`.

## Read-set

`src/index.ts:345-497`, `error/PSystemError.java` (`getTextFullBody`, `getTextBlock`),
`command/PSystemCommandFactory.java` (`createSystem`), `measurements/probes/comment-*`, `empty-comment-mindmap.*`,
`classy.*`, `second-block.*`.

## Interface contract

Consumes T1's `BlockUmlOk.sourceLines`. Produces the block error builder that T3 extends with the index.

## Acceptance

- Given `comment-sequence.puml`, when `renderSync` and `render`, then both list `@startuml`, `A -> B : one`, `[bad` at
  line 7.
- Given `comment-welcome5.puml` (5 raw lines, 3 after preprocessing), then the Welcome block is drawn.
- Given `empty-comment-mindmap.puml`, then the page says line 5 and lists `@startmindmap`, `@endmindmap`.
- Given `second-block.puml`, when `renderAll`, then the second page says line 7.
- Given `classy.puml` with the fixture include store, then `@startuml` and a blank line are listed, at line 5.
- `listing-probe`: at least 626 `same`, no row lost.

Expect the two #287 rows of `object-colour-refusal.authored.test.ts` to ask to move: move them to `ERROR_PAGE` in this
commit, delete `LISTS_STRIPPED`, and keep `ocr-desc-map-dup` OPEN (#286).

## Quality bar

As T1. Observability: N/A. Rollback: Reversible.

Commit: `fix(error): list the preprocessed source on an error page` · `Refs: #287, #371`.
