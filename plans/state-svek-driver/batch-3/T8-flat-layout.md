# T8: flat state laid out through the core maker

**Upstream:** `CucaDiagramFileMakerSvek.java:59-88`, `GraphvizImageBuilder.java:157-256, 345-405`,
`SvekResult.java:69-135`, `SvekNode.java` (`getMinX`/`getMinY`/`moveSvek`), `SvekEdge.java:675-824` (`solveLine`).

**Writes:**
- `src/diagrams/state/layout.ts`: the flat branch calls `new CucaDiagramFileMakerSvek(diagram).getTextBlock(seams)`,
  with `leafImageOf` (T3's adapter) and `minMaxOf` (state's extent).
- `src/diagrams/state/state-svek-geometry.ts` (new): `StateGeometry` from the result's `DotStringFactory`/
  `Bibliotekon`.
  - Nodes: `SvekNode` min point and image dimension, keyed by entity uid.
  - Clusters: none on the flat path.
  - Notes: the `NOTE` nodes, and the opale fold's result.
  - The document's `originShift`/margin, as `applyStateDocumentMargin` does today.
- Retire `state-dot-graph.ts`. Retire `state-hidden.ts`: `SvekNode#isHidden`/`SvekEdge#isHidden` answer it
  (`SvekResult.java:85,98`). Retire `state-note-attach.ts`'s flat use: core's opale fold
  (`graphviz-image-builder-opale.ts`) answers it.
- Rewrite the tests that reached them. Lower `STEP_COUNTS.state` and regenerate the general pin.

## Steps

1. The diagram object: `layoutState` takes the AST today. Thread the core `StateDiagram` from `parseState` (it is
   already built: `parser.ts:406`, `state-ast-from-diagram.ts:187`) to the layout. Keep the AST for the renderer's
   non-geometry fields until a later task removes the need. Journal the shape you choose.
2. The flat branch must give every flat golden the same `DotInputGraph` as today (state DOT-parity, all EQUAL), and
   an SVG equal to or closer to the jar. The read-back must use the `DotLayoutResult` read the core driver uses
   (`graph-layout-svek-read.ts`, sdc D2), not a second one.
3. Entity ids: the seam's node id is the entity uid (sdc journal rows 4, 13). State's renderer ids
   (`renderer-uid.ts`) are unaffected. Prove it with the snapshot's SVG `id` attributes.
4. Re-entrancy: add a unit test that renders a state note embedding a state diagram (`{{ }}`). Both layouts must
   complete with separate `Bibliotekon`s.

## Acceptance
- Given every flat state golden, then `state-dot-parity` stays EQUAL, with sizes within each backlog's pin.
- Given every flat state snapshot input, then each `DIFF` is jar-ward (`jar-ward.mts` exit 0), and no conformant row
  is lost.
- Given a flat diagram with `hide` on a state and on a link, then the hidden node and edge are laid out and not drawn,
  as `SvekResult.java:85,98` does, and the SVG equals the base.
- Given the retirements, then `STEP_COUNTS.state` loses `DotStringFactory` 1 and `SvekResult` 1 (`state-hidden`), and
  `GraphvizImageBuilder` and `SvekEdge` lose the rows whose files are gone.

Observability: N/A. Rollback: Reversible.
