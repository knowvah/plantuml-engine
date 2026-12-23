# T8: the type goes

**Context (D2).** Only the top of the chain still builds a `ScaledTheme`.

**Writes:** delete `src/diagrams/class/class-scale-geo.ts`. Modify `src/diagrams/class/renderer.ts`,
`renderer-leaf.ts`, `renderer-document.ts`, `class-svek-read.ts`, `ast.ts` (doc comment),
`src/core/svek/image/{Opale,EntityImageDescriptionDelegates}.ts` and `src/core/usymbol-shapes.ts` (doc comments), the
remaining tests, `docs/catalog.md` (generated), `tests/architecture/cuca-fork-pin.json` (generated).

**Read:** `src/diagrams/sequence/sequence-shadow.ts`. Sequence has its own `scaleK`, which is not this mission's: leave
its code alone.

## Steps

1. Replace the last uses, then delete the file. `scaleClassTheme` also copies theme fields: confirm that a factor of 1
   changes none before you drop the call.
2. Doc comments in core that name `class-scale-geo-note.ts` or `theme.scaleK` say what is true now. Published comments
   must not change (stop condition 5).
3. Run `npm run catalog` and `npx tsx scripts/update-cuca-fork-pin.ts`.

## Acceptance
- Given `src/diagrams/class/`, then no file names `scaleK`, `ScaledTheme` or `scaleClassTheme`.
- Given the snapshot against the batch start, then 0 inputs changed.
- Given `npm run typecheck`, then it passes with no cast added.

Observability: N/A. Rollback: Reversible.
