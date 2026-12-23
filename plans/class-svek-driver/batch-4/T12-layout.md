# T12: class laid out through the core maker

**Upstream (pin):** `svek/CucaDiagramFileMakerSvek.java:59-120`; `net/atmp/CucaDiagram.java:462-510`;
`svek/SvekResult.java:69-135`; `svek/GraphvizImageBuilder.java:205-345`; `NewpagedDiagram.java`.

**Writes:**
- `src/diagrams/class/class-svek-pass.ts` (new): calls `new CucaDiagramFileMakerSvek(diagram).getTextBlock(seams)` with
  `leafImageOf` (T11), `minMaxOf` (D4) and `svekFrame: true`. It is class's one seam supplier.
- `src/diagrams/class/class-svek-read.ts` (new): `ClassGeometry` from the solved `Bibliotekon`, by survey section 4.
- `src/diagrams/class/layout.ts` and `class-layout-multipage.ts`: `layoutSinglePage` runs one pass; `layoutGraph` goes.
- Retire, by the survey: `class-dot-{graph,graph-assembly,edges,edge-order,together,width-floors}`, `class-link-order`,
  `class-leaf-order`, `class-node-map-order`, `class-role-margins`, `class-entity-port`, `class-hexagon-leaf`,
  `class-svek-pass0`, `class-geo-builders*` where nothing else reads them. ELK's readers wait for T16.
- `tests/architecture/svek-driver.test.ts`: `SEAM_SUPPLIERS`, the `svekFrame` list, and their titles.

**Read:** `src/diagrams/description/{description-svek-pass,description-svek-read}.ts` (the closest model);
`src/diagrams/class/{class-ast-from-diagram,class-visibility,layout-ink-extent,class-nested-diagram-renderer}.ts`;
`src/index.ts` (`renderPagesSync`, `renderBlockPages`: how often one parse is laid out).

**Interface output (T13, T14):** `ClassGeometry.passes`: one entry per page, each
`{ bibliotekon, inputs, entityOf, clusterOfUid, noteSkinParam, dy }`, the shape of `DescriptionSvekLines`. If both
engines can use one type, move it to core.

## Steps

1. Read the entity-to-record map **before** the layout: the driver mutes empty packages (D11).
2. Leaves come back in `Bibliotekon#allNodes` order, which replaces `computeLeafDrawOrder`; clusters in `allCluster`.
3. The degenerate page goes through the maker too (`getDegeneratedImage`), and so does the empty one.
4. `!pragma layout smetana` takes the same path and keeps its own leaf order. `!pragma layout elk` keeps its branch.
5. Keep `EdgeGeo` filled for the old line renderer until T13.

## Acceptance
- Given every class and object golden, then both DOT-parity files stay EQUAL, and no backlog entry rises.
- Given every class snapshot input, then each `DIFF` is jar-ward and no conformant row is lost.
- Given a class whose body embeds a class diagram with `{{ }}`, then both layouts complete with separate `Bibliotekon`s.
- Given a two-page `newpage` source, then each page's leaves equal the page rendered alone, moved by its `y`.
- Given the same source rendered twice, then both SVGs are equal.

Observability: N/A. Rollback: Reversible.
