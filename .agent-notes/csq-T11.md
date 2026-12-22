# csq T11: packages, headers, empty packages

## Observation: a class group's entity had no USymbol
- **Context**: `Cluster#getStyle` and `ClusterHeader` choose their query by the group's symbol.
- **Finding**: the class parser kept the opener's keyword on the namespace only, so every symbol container (`node`,
  `frame`, ...) asked for the package style. Upstream sets it at the opener (`CommandPackage.java:208-212`,
  `CommandPackageWithUSymbol.java:202`). `class-group-entities.ts#setGroupSymbol` does it now.
- **Impact**: a core query that switches on `getUSymbol()` is only right when the engine's parser fills the entity.
- **Confidence**: High

## Observation: a drawn group can push the canvas past its box
- **Context**: `p_package_tag` was 6 px short.
- **Finding**: `SvgGraphics#svgPath` counts an arc's radius and twice the shadow (`SvgGraphics.java:870-903`).
  `class-group-extent.ts` measures it, and `RenderFragment.drawnMaxX/Y` carries it through chrome and margin.
- **Impact**: seed that canvas at 0x0. Seeding it with the box moved the `scale-label` row away from the jar.
- **Confidence**: High

## Observation: the package stereotype font is a skinparam font
- **Context**: an empty package's stereotype.
- **Finding**: `EntityImageEmptyPackage` asks `FontParam.PACKAGE_STEREOTYPE` of the skin param, not a style, so
  `packageStereotypeFontSize` and `defaultFont*` apply (`SkinParam.java:453-565`, ported as `SkinParamFont.ts`).
- **Impact**: a `<style>` never reaches that font.
- **Confidence**: High

## Observation: shadow filter ids are per document
- **Context**: groups drawn by klimt inside the class string renderer.
- **Finding**: a fragment drawn on its own makes its own filter id. The jar has one filter per document.
- **Impact**: map a fragment's filter onto the document's (`onDocumentShadow`).
- **Confidence**: High
