# T3: class exports through the core exporter

**Context (D1, D9).** The change is small because core already does the work. Class hands over what it knows (1x body,
`ScaleSpec`, `dpi`) and stops scaling. ELK follows, as both layouts go through one renderer.

**Upstream (pin):** `UgDiagram.java` `getExporter`, `addChrome`; `core/TextBlockExporter.java:159-177`, `:310-320`;
`klimt/drawing/svg/SvgGraphics.java:540-541`; `klimt/geom/USegment.java:93-111`.

**Writes:** `src/diagrams/class/layout.ts`, `src/diagrams/class/index.ts`, `src/diagrams/class/renderer.ts`,
`src/diagrams/class/class-cluster-header.ts`, `src/diagrams/class/class-geo-geometry-types.ts`,
`src/core/assemble-svg.ts`, `src/core/svg-format.ts`, `tests/fixtures/class-scale-export/{class,elk}/`, the authored
gate, `tests/unit/class/layout-scale.test.ts`, `tests/unit/class/layout-dpi.test.ts`,
`tests/unit/core/tim/python-vega.ratchet.{expected-failures,reasons}.json`.

**Read:** `src/diagrams/state/renderer.ts:440-470`; `src/core/TextBlockExporter.ts#exportTo`; the matching hunks of
`measurements/spike.patch`.

## Steps

1. Red: copy every `probes/class` and `probes/elk` source into the gate with its oracle. ELK rows need
   `options.elk`; sprite and emoji rows need the asset stores (`tests/helpers/{emoji,sprite}-assets-store.ts`) and
   `fixtureIncludeStore()`.
2. `layoutClass` returns the 1x geometry with `scale: ast.scale`. The ELK path must carry it too: set it where both
   layouts meet, in `index.ts#layoutSync`, or in both, but not in one alone.
3. `renderClass` draws inside `withDeferredFormat` and sets `scaleSpec`, `dpi` and `numbersDeferred`.
4. `finalizeClassFragment`: canvas from the larger of the declared size and the drawn maximum, `exportedDimension` when
   chrome did not set it, the border, `exportTo`, then the background at the exported size as the first child.
5. `placedClusterHeaderBody` uses the deferred body under a deferred draw (D9).
6. Rewrite the six `layout-scale.test.ts` cases against the assembled SVG root and the fragment's `scaleSpec`. The
   fractional `scale max` cases keep their point: the factor reads the untruncated dimension.
7. Remove `puml/theme_same_as_legacy#svg` from both vega ratchet files. The ratchet test demands it.

**Interface output (T5):** `ClassGeometry.scale?: ScaleSpec`.

## Acceptance
- Given `skinparam dpi 100` or `scale 2` with a title, then the row has 0 diffs, title font size and canvas included.
- Given `!pragma layout elk` and `scale 2`, then the root is 136 wide and the row has 0 diffs.
- Given a scaled class with `jar:archimate/network`, by `scale` and by `dpi`, or with `<:wrench:>`, then the diagram is
  drawn and the row has 0 diffs.
- Given a scaled class whose member reads `x="10" width="5"`, then its text is unchanged.
- Given the snapshot, then 0 are further, and an unscaled input with no border has not changed at all.

Observability: N/A. Rollback: Reversible.
