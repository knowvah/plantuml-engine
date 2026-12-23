# T13: lines drawn by core

**Upstream (pin):** `svek/SvekResult.java:91-100`; `svek/SvekEdge.java:882-1070`; `core/TextBlockExporter.java:316-318`.

**Writes:** `src/diagrams/class/class-svek-lines.ts` (new), `renderer.ts` (section 3 of `renderClass`),
`class-scale-geo.ts`, `class-layout-shift.ts`, `layout-ink-extent.ts` (the lines' ink comes from the core walk). Retire,
by the survey: `renderer-{edge,edge-extras,edge-label,arrowhead,arrowhead-ink,arrowhead-middle,arrowhead-move,
arrowhead-contact,assoc-lollipop,note-link-box}`, `class-edge-*`, `class-kal*`, `class-magic-arrow`,
`class-layout-edge-labels`, `class-note-link-box`, `class-ink-{dot-path,note,edge-label-margin}`, `class-scale-geo-edge`,
`class-geo-edge-*`, and `src/core/edge-label-box*.ts` once nothing imports it. Rewrite the tests that reached them.

**Read:** `src/core/svek/svek-result-edges.ts`; `src/core/klimt/document-shell-fragment.ts:195-245`;
`src/diagrams/class/{renderer-usymbol-entity,renderer-document,class-layout-scale-resolve}.ts`;
`src/diagrams/description/description-svek-lines.ts`; dsd journal rows 27 and 35.

## Steps

1. Compare first: for each snapshot input, the old line's SVG and core's line, element by element. Journal each kind of
   difference with its Java line. Then switch.
2. Draw each page's lines into one klimt fragment with the diagram's scale factor (D3), at upstream's place: after every
   cluster and leaf. One id set covers one page. The fragment's extent joins the document's width and height, as the
   `usymbolEntityFragments` do.
3. The ink walk (`respectHidden` false) and the draw each run once per pass (D5). `renderClass` must not draw one pass
   twice: if a caller renders one geometry twice, the second render must equal the first.
4. Handwritten style, `skinparam shadowing` on lines, link urls and tooltips, and the interactive SVG option: check one
   probe of each against the base.

## Acceptance
- Given every class snapshot input, then each `DIFF` is jar-ward, and no conformant row is lost.
- Given `scale 1.5` on a diagram with a labelled link, then the line's points, stroke width and font size equal the jar's.
- Given one `ClassGeometry` with overlapping Kal boxes rendered twice, then both fragments are equal.
- Given a hidden link, then only its comment and group are drawn, and the document size still counts it.
- Given the retirements, then `STEP_COUNTS.class` has no `SvekEdge` entry but those of parser files the survey names.

Observability: N/A. Rollback: Reversible.
