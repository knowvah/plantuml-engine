# T3: edge-end ports as seam attributes

**Context.** 83 description inputs fail in the core driver because an edge names `ent0002:h` as a node (gap 1, D5).

**Upstream (pin):** `svek/Bibliotekon.java:124-138` (`getNodeUid`), `abel/Link.java:219-231` (`getEntityPort1/2`),
`cucadiagram/EntityPort.java:50-75` (`create`, `forPort`, `getFullString`, `getPrefix`), `svek/SvekNode.java:383-396`
(`isShielded`).

**Writes:** `src/core/svek/svek-edge-dot-line.ts` (`appendLine`), `src/core/svek/svek-edge-line.ts` (the start and end
ids), `src/core/svek/Bibliotekon.ts`; tests in `tests/unit/core/svek/svek-edge-dot-line.test.ts`.

**Read:** `src/core/graph-layout-build-edges.ts:85-135` (how the seam applies ports, and its own `PORT_P` rule for
`isPort` nodes); `src/core/graph-layout.types.ts:195-240`;
`src/diagrams/description/layout-helpers-shape-endpoint.ts:214-237` and `layout-leaf-type.ts:68-84` (the copies);
`plans/svek-driver-core/decision-journal.md` rows 6-15 (seam ids, `isLayoutComplete`).

## Steps

1. Split each end into the node id (`EntityPort#getPrefix`) and its port: `h` when shielded, `P` when
   `usePortP()`, the encoded member port when the link names one. Check which wins when a shielded node has a member
   port: upstream writes `uid:h:port` (`getFullString` over `getNodeUid`). Keep what graphviz does with it, shown by an
   oracle, and journal it.
2. `appendLine` writes `from`/`to` as bare ids and the ports as `attributes.tailport`/`headport`.
3. Correct the comment in `GraphvizImageBuilder.ts:127-130`: the retry is reachable when an edge names an unknown node.

## Acceptance
- Given a link from a plain node to a shielded one, when `appendLine` runs, then `to` is the bare uid,
  `attributes.headport` is `'h'` and `tailport` is absent.
- Given a link leaving a map row, then `tailport` is `Ports.encodePortNameToId(<row>)`.
- Given gap 1's 83 inputs, when `spike-core-dot.mts` runs, then none throws `newrank` or `did not lay out edge`, and
  each is EQUAL or differs only by another gap's row.
- Given the five engines, then the snapshot shows 0 diffs.

Observability: N/A. Rollback: Reversible.
