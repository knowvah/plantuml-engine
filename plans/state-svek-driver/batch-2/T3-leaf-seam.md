# T3: the leaf image and extent seams, and state's adapter

**Upstream:** `GraphvizImageBuilder.java:386-402` (`printEntityInternal`), `SvekResult.java:126-135`
(`calculateDimension`), `IEntityImage.java`.

**Writes:**
- `src/core/svek/svek-driver-seams.ts`: optional `leafImageOf` (D2) and `minMaxOf` (D4), each documented as port-only
  and naming the issue that retires it.
- `src/core/svek/GraphvizImageBuilder.ts` (`printEntityInternal`) and `src/core/svek/SvekResult.ts`
  (`calculateDimension`), plus the `SvekResultSeams` plumbing.
- `src/diagrams/state/state-leaf-image.ts` (new): `StateLeafImage implements IEntityImage`.
- The `SvekSkinParam` members T2 section 4 found missing, on state's skin param: a new
  `src/diagrams/state/state-skin-param.ts` (the engine's `SkinParam` slice, as `activity-legacy-skin-param.ts` does),
  built by `createStateDiagram`. Its values must equal today's `Theme` reads (survey section 4).
- Thread the core `StateDiagram` to the layout (`StateDiagramAST.diagram`, set by `parseState`), which T8 step 1 needs
  and the leaf measurement below needs now.
- Re-run `measurements/leaf-seam.mts` over the new skin param and journal each row of survey section 2 (`core` or
  `adapter`).
- Tests: `tests/unit/core/svek/svek-driver-seams.test.ts`, `tests/unit/state/state-leaf-image.test.ts`.

## Steps

1. `printEntityInternal`: `getSvekImage()` first, then `seams.leafImageOf?.(ent)`, then `createEntityImageBlock`.
   With no seam, behaviour is unchanged. Legacy activity and Chen pass none: run the five-engine snapshot.
2. `calculateDimension`: when `minMaxOf` is set, use it in place of `inkWalk(drawU)`, and keep the one-time
   `moveDelta(dx, dy)` from `svekInkShift`.
3. `StateLeafImage`: built from the core `Entity` and the state sizer's result (T2 section 2's "adapter" rows).
   - `calculateDimension`, `getShapeType`, `getShield`, `getOverscanX` and `isHidden` come from today's values:
     `measureState` and the note sizer; the shapes from `state-leaf-node.ts#buildLeafNode`.
   - `drawU` throws `UnportedError('state leaf drawU', '#303')`.
   - The "core" rows of T2's table answer `undefined`, so core `GeneralImageBuilder` builds them.

## Acceptance
- Given no `leafImageOf`, when a legacy activity golden is laid out, then the snapshot is unchanged (0 diffs, all five
  engines).
- Given each flat state golden, when its leaves are imaged through the seam, then every `DotInputNode`
  `SvekNode#appendShape` writes has the width, height and shape that `state-dot-graph.ts#buildDotGraph` writes for
  that leaf. Call `buildDotGraph` in the test.
- Given a `minMaxOf` returning a known `MinMax`, then `calculateDimension` answers `svekDimension` of it, and the
  nodes moved by `svekInkShift` exactly once.

Observability: N/A. Rollback: Reversible.
