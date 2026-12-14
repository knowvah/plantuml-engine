# T12: description laid out through the core maker

**Upstream (pin):** `svek/CucaDiagramFileMakerSvek.java:59-120` (`getOrderedLinks` included);
`net/atmp/CucaDiagram.java:462-494`; `svek/SvekResult.java:69-135`; `svek/GraphvizImageBuilder.java:205-300`.

**Writes:**
- `src/diagrams/description/layout.ts`: `layoutDescription` calls `new CucaDiagramFileMakerSvek(diagram).getTextBlock(seams)`
  with `leafImageOf` (T11) and `minMaxOf` (D4). `runLayout` and `layoutGraph` go.
- `src/diagrams/description/description-svek-read.ts` (new): `DescriptionGeometry` from the solved `Bibliotekon`, by
  survey section 4. The name map (entity uid → AST id) is read **before** `getTextBlock`.
- Retire `link-order.ts` (core `getOrderedLinks` does it) and `degenerateSingleLeaf` (T7).
- `tests/architecture/svek-driver.test.ts`: `SEAM_SUPPLIERS` and its test title gain description's one module.

**Read:** `src/diagrams/state/state-svek-composite.ts:97-110, 343-420`; `src/diagrams/state/state-svek-pass-read.ts`;
`src/core/svek/{SvekResult,svek-driver-seams}.ts`; `src/diagrams/description/{layout.ts:214-483,layout-ink-shift.ts}`.

**Interface output (consumed by T13, T14):** `DescriptionGeometry.pass: { bibliotekon, names, inputs, dx, dy,
frameCorrection }`, the shape of `FlatSvekLines` (`state-svek-lines.ts:41-70`). If both engines can use one type, move it
to core.

## Steps

1. Thread the core diagram (`ast.diagram`) into the layout. It is already built by `parse-state.ts#finalizePage`.
2. Read back nodes, clusters and edges. Keep edge geometry filled for the old renderer until T13.
3. `!pragma layout smetana` takes the same path and keeps `smetanaDrawOrder`. `!pragma layout elk` keeps its branch
   (T16).
4. Laying out twice must give the same result: `getTextBlock` mutes empty groups and adds phantoms. Check whether the
   public API lays a parsed diagram out more than once, and test it.

## Acceptance
- Given every description golden, then `description-parity.ratchet.test.ts` stays EQUAL, with both backlogs unchanged.
- Given every description snapshot input, then each `DIFF` is jar-ward and no conformant row is lost.
- Given a component embedding a class diagram with `{{ }}`, then both layouts complete with separate `Bibliotekon`s.
- Given the same parsed diagram rendered twice, then both SVGs are equal.
- Given `ptw-nested`, then the cluster's `nodeIds` list `n` before `Inner` (#278).

Observability: N/A. Rollback: Reversible.
