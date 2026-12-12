## Observation: class engine drops export scale (dpi/scale) for chrome
- **Context**: vega puml/theme_same_as_legacy#svg (`!theme cerulean` + `title`, 15 diffs).
- **Finding**: not the theme and not Python. `skinparam dpi 100` (cerulean sets it, theme line 205) or `scale 2` + `title` on a CLASS-typed diagram: the jar scales the chrome-decorated block (UgDiagram.java:169-190 addChrome, then TextBlockExporter.java:159-170,316-320 `scale*dpi/96` over the chrome-and-margin dimension); the port scales the class geometry only (class/layout.ts:430-433 `scaleClassGeometry`), the title stays at 1x. Description has the deferral (description/index.ts:183 `numbersDeferred`); class does not.
- **Impact**: any titled/legended class diagram with scale or dpi diverges. Fix is a class-engine port of the description chrome-then-scale path, not a small patch.
- **Confidence**: High (jar probes in /tmp/ppp-C: title-only dpi 100, class A + title + dpi 100, class A + title + scale 2 all differ; `/tmp` does not persist: regenerate each with `scripts/oracle-render.sh <abs-out-dir> <puml>` over a `class A` diagram plus a `title`, and `skinparam dpi 100` or `scale 2`).

## Observation: pin-goldens needed for a 0-diff sequence baseline row
- **Context**: re-pinning femixi-54 / sarico-38 in oracle/goldens/svg-sequence/diff-baseline.json.
- **Finding**: sequence.diff-baseline.ratchet.test.ts forbids a `baseline` row at diffCount 0; the convention is plans/sequence-divergence-drive/tools/pin-goldens.mts (adds ratchet row, routing/refusal clones, +2 on four totals) and a diff-census regeneration (`npx jiti tests/oracle/svg-conformance/sequence-diff-census.ts`).
- **Impact**: a future row reaching 0 diffs needs the same four count bumps (routing manifest, pinnedAgree, refusal manifest, pinnedRendering).
- **Confidence**: High.
