# T4: state commands build a Stereogroup (#243)

**Writes:** `src/diagrams/state/state-commands-declarations.ts`, `state-entity-position.ts`, `state-pseudokind.ts`,
their unit tests.

## Steps

1. Read `CommandCreateState.java` whole (the `STEREOGROUP` regex part, `:180-240`), `CommandCreatePackageState.java`,
   `stereo/Stereogroup.java` (`:76-79` several groups, `getLeafType`, `buildStereotype`, `getInnerColors` `:163-213`)
   and `klimt/color/Colors.java:221-236` (`applyStyle`). Then `src/core/stereo/Stereogroup.ts` and how activity calls it.
2. Replace `STEREO_OPT` with upstream's stereogroup regex part (the core `Stereogroup` exports the pattern if activity
   uses one; reuse it). Set the stereotype from `Stereogroup`, merge `getInnerColors` into the entity's `Colors`
   after the command's own colours, as `:230`. Pseudostate kinds (`<<choice>>`, `<<history>>`, `<<fork>>`, …) come
   from `Stereogroup#getLeafType` where upstream reads it, and `getEntityPosition` from the stereotype as
   `Entity#getEntityPosition` does.
3. Inner colours must reach the drawing even before batch 3: they are entity `Colors`, which the renderer's inline
   colour path already reads. If it does not for a shape, note the shape for T6/T7a rather than adding a theme read.

## Acceptance

- Given `state A <<foo>> <<bar>>`, when it parses, then `A`'s entity stereotype has labels `foo`, `bar` in that order
  and the source no longer refuses.
- Given `state h1 <<history>> #gold;line:red;text:blue`, then the history entity's colours hold BACK `#FFD700`,
  LINE `#F00`, TEXT `#00F`.
- Given `inline_stereotype_style` and `history_inline_color`, then neither draws an error page; their diff counts
  fall (pin them; the rest of their residual may wait for T6/T7a).
- Given the snapshot, then every difference is on a `tests/fixtures/state-style` row or a corpus row that moves toward
  the jar, journaled.

Observability: N/A. Rollback: Reversible.
