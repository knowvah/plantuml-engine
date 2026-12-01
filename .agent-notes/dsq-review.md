# dsq review (2026-12-01)

## Observation: stale upstream citations outside the dsq write-set
- **Context**: Re-pointing the wrong `file:line` citations the dsq code review found, in the files the mission touched.
- **Finding**: The same wrong ranges recur in files dsq did not touch. Against `~/git/knowvah/plantuml` today: `CommonCommands.java:78-81` is the sprite block (skinparam is :64-66, style :89-91): `src/core/style/style-dispatch.ts:8`, the `*-style-dispatch.ts` of wire/ebnf/regex/timing/cheneer/activity-legacy, `src/diagrams/state/{StateDiagram,parser}.ts`, `tests/unit/state/state-skin-param.test.ts`. `SvekEdge.java:816-821` is not `getDefaultStyleDefinition` (:843-846), and `:874-876`/`:874-893`/`:874-905` are not the `drawU` style merge, `Rainbow.build` and colour (:899-916): `src/core/svek/SvekEdge.ts:104,108`, `src/core/theme-graph-colors-{b,c}.ts`, `src/core/style-cascade-class.ts:208`, class/cheneer/activity-legacy `renderer-edge.ts`, state link-style files, several tests. `Cluster.java:286-296` should be 288-298: `src/core/style-map-element.ts:82`, `src/core/style-element-scope.ts:192`, `src/diagrams/class/class-cluster-corner.ts:9`. `Entity.java:165` should be :167: `src/diagrams/description/ast.ts:145`.
- **Impact**: A citation that does not quote the Java breaks the CLAUDE.md "matches upstream puts file:line in the same sentence" rule; a dedicated cleanup PR can sweep them with `grep -rn` on these patterns.
- **Confidence**: High

## Observation: firstPageOf kept a later page's skinparam order
- **Context**: Unit-testing `parse-style.ts#firstPageStyleDispatch` with a skinparam key assigned on both pages.
- **Finding**: `StyleAndSkinparamCollector#setSkinparam` records a key's order from its last assignment on any page (`preprocessor-collector.ts:409-413`). `firstPageOf` filtered that map by key, keeping the later page's counter, so `declarationsOf` sorted page 1's skinparam after page 1's `<style>` and it overrode it (jar: the `<style>` wins). Fixed by rebuilding the map from the kept assignments, as `activity-box-builder-at.ts:33-37` already did.
- **Impact**: Any other per-page filter of `declarationOrder` must rebuild the skinparam order from its kept assignments, not filter the collector's map.
- **Confidence**: High

## Observation: a `//` comment never reaches the bundled d.ts
- **Context**: Adding a review note beside `ThemeGraphColorsC`'s JSDoc, which D4 pins byte-identical in `dist/*.d.ts`.
- **Finding**: `tsc --declaration` drops `//` line comments and keeps `/** */` blocks (checked on a probe file); with `vite-plugin-dts` `bundleTypes: true` the built `dist/plantuml-engine.d.ts` stayed byte-identical after a `//` note was added inside the interface.
- **Impact**: A note on a d.ts-pinned declaration goes in a `//` comment; editing its JSDoc moves the d.ts (stop condition 5 of the dsq brief).
- **Confidence**: High
