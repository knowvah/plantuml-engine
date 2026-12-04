## Observation: a class diagram's core skin param carries no `<style>` rules
- **Context**: cmc T10, trying to route `class-usymbol-title-style.ts` through core `Entity#getCurrentStyleBuilder`.
- **Finding**: `createClassDiagram` (`class-page-finish.ts:23`) builds the diagram with an empty style dispatch, and `SkinParamFresh#getCurrentStyleBuilder` (`src/core/skin/SkinParamFresh.ts:135-137`) builds from an empty skin param. The class `<style>`/`skinparam` blocks reach layout only through `services.styleBuilder(generation)` and `UmlSource.stylePositions`. Core `Entity#getCurrentStyleBuilder()` on a class leaf therefore returns a default-only builder.
- **Impact**: a class reader that asks a core entity or link for its style drops every `<style>` rule until #308 (step 4 of #222) makes the diagram's skin param carry the builder.
- **Confidence**: High

## Observation: unit tests lay out hand-built class ASTs without core links
- **Context**: cmc T10, reading `rel.link` in layout (`linkSvgId`, the group-inheritance sametail).
- **Finding**: about 80 unit tests (`layout.test.ts`, `renderer.test.ts`, `class-geo-builders.test.ts` and others) build `ClassDiagramAST`/`EdgeGeo` literals with no diagram, so `Relationship.link` and `Classifier.entity` are absent. Every parsed page carries both: `relationshipsOf` projects only bound records.
- **Impact**: a layout reader of core state must tolerate the absent link (omit the attribute, skip the count) or the hand-built tests must move to parsed sources. A guard that throws breaks them.
- **Confidence**: High
