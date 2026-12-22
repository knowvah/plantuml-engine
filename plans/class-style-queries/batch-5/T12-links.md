# T12: links

**Read first:** `svek/SvekEdge.java:280-320,860-960,1365-1372`; `svek/GraphvizImageBuilder.java:110-130,255-280`;
`svek/Kal.java:85-140`; core `style/style-reads.ts#linkStylesOf`; `src/diagrams/description/renderer-edge.ts` and
`description-caller-links.ts` (dsq T7 made the same move).

**Do:**
1. Line colour, thickness and dash, head colour, label font and cardinality font come from the link's builder. Only the
   label's *wrap width* reads the diagram's builder (`SvekEdge.java:289-290`).
2. The DOT reservation (`class-layout-edge-labels.ts`, `class-dot-graph*.ts`) and the renderer must use the same font.
3. Qualifiers read `KalStyle`, on the diagram's builder, with the qualified class's stereotype and stereostyles
   (`Kal.java:93-95`).
4. The arrow and cardinality theme fields keep their writer for the other engines (D3).
5. `renderer-edge.ts` has 503 lines: take code out before adding any.

## Acceptance
- Given `p_link_tag` and `m258_debug_class`, then both are ZERO: the link's own thickness and label font are used.
- Given a `<style>` between two links and no `skinparam`, then each link keeps the style current at its line.
- Given a `skinparam` after a link, then the link still uses the builder at its line, unlike an entity
  (`SvekEdge.java:1369-1371`).
- Given `p_qualifier`, then it stays ZERO.

Observability: N/A. Rollback: Reversible (revert the commit).
